# C4 Livello 3 — Component Diagram (Bounded Contexts & Clean Architecture)

**Navigazione:** [Indice](./README.md) · [C4-1 Context](./c4-1-context.md) · [C4-2 Container](./c4-2-container.md) · **C4-3 Components** · [C4-4 Code](./c4-4-code-and-domain.md) · [Flussi & ADR](./flows-and-adr.md) · [Guida Studio](./study-guide.md) · [01 TS](./study/01-typescript-essentials.md) · [02 NestJS](./study/02-nestjs-essentials.md) · [03 DDD](./study/03-ddd-essentials.md) · [04 Clean Arch](./study/04-clean-architecture-essentials.md) · [05 Mappa & Lab](./study/05-mappa-concetti-e-laboratorio.md) · [06 Angular](./study/06-angular-ddd-essentials.md)

Il **Component Diagram** scende all'interno del container `Clean Shop API` per mostrare come i 4 Bounded Context sono organizzati in **layer concentrici** e come collaborano rispettando il **Dependency Inversion Principle (DIP)** e l'**Anti-Corruption Layer (ACL)**.

---

## 1. Vista Globale dei Moduli e delle Integrazioni Cross-Context

In NestJS ogni Bounded Context corrisponde a un `@Module` autonomo. Le comunicazioni tra moduli seguono **due soli canali controllati**:

1. **Sincrono (Read/Validation via ACL)**: un modulo esporta il token del proprio Repository (es. `CUSTOMER_REPOSITORY`, `PRODUCT_REPOSITORY`, `ORDER_REPOSITORY`); il modulo chiamante definisce una **propria Port** e scrive un **Adapter** infrastrutturale che traduce i dati.
2. **Asincrono (Event-Driven via `@nestjs/cqrs`)**: un aggregato emette un Domain Event (`PaymentCompletedEvent`), raccolto da una **Saga** (`OrderFulfillmentSaga`) o da un **Event Handler** (`OrderConfirmedHandler`) di un altro modulo, evitando dipendenze circolari.

```mermaid
C4Component
    title Component Diagram — Mappa dei Bounded Context e delle Integrazioni

    Container_Boundary(api, "Clean Shop API (NestJS Modular Monolith)") {
        Component(cqrs, "CQRS Bus", "@nestjs/cqrs", "CommandBus, QueryBus, EventBus (RxJS) condivisi globalmente via CqrsModule.forRoot()")

        Component(customerMod, "CustomerModule", "Bounded Context", "Controller, Register/Delete Command, Get/List Query, Customer Aggregate, DrizzleCustomerRepository, NotificationPort (Nodemailer/Console)")
        Component(productMod, "ProductModule", "Bounded Context", "Controller, Create/Delete Command, Get/List Query, Product Aggregate, ProductRepository factory (Drizzle / Mongo)")
        Component(orderMod, "OrderModule", "Bounded Context", "Controller, 5 Command (Place/Confirm/Ship/Deliver/Cancel), 2 Query, 5 EventHandler, OrderFulfillmentSaga, Order Aggregate, CustomerAdapter, ProductAdapter, DrizzleOrderRepository")
        Component(paymentMod, "PaymentModule", "Bounded Context", "Controller (+ Stripe Webhook), Create/Confirm Command, Payment Aggregate, OrderPricingAdapter, StripePaymentAdapter, DrizzlePaymentRepository")

        Component(sharedMod, "Shared Kernel & Infra", "src/shared/", "Entity, AggregateRoot, UniqueId, Money, DomainException, ApplicationException, ExceptionFilters, DrizzleModule, MongoModule")
    }

    Rel(orderMod, customerMod, "Importa CustomerModule; CustomerAdapter usa CUSTOMER_REPOSITORY; EventHandlers usano NOTIFICATION_SERVICE", "DI / ACL")
    Rel(orderMod, productMod, "Importa ProductModule; ProductAdapter usa PRODUCT_REPOSITORY", "DI / ACL")
    Rel(paymentMod, orderMod, "Importa OrderModule; OrderPricingAdapter usa ORDER_REPOSITORY", "DI / ACL")
    Rel(paymentMod, cqrs, "Pubblica PaymentCompletedEvent", "EventBus")
    Rel(cqrs, orderMod, "OrderFulfillmentSaga intercetta PaymentCompletedEvent e invia ConfirmOrderCommand", "RxJS Saga → CommandBus")

    Rel(customerMod, sharedMod, "Usa Value Objects, Exceptions, DrizzleModule", "Import")
    Rel(productMod, sharedMod, "Usa Value Objects, Exceptions, DrizzleModule, MongoModule", "Import")
    Rel(orderMod, sharedMod, "Usa Value Objects, Exceptions, DrizzleModule", "Import")
    Rel(paymentMod, sharedMod, "Usa Value Objects, Exceptions, DrizzleModule", "Import")
```

### Perché questo grafo di importazioni è aciclico

Osserva la direzione delle dipendenze tra moduli NestJS:
```text
PaymentModule ──imports──▶ OrderModule ──imports──▶ CustomerModule
                                       └──imports──▶ ProductModule
```
* `PaymentModule` importa `OrderModule` per leggere i prezzi dell'ordine (`OrderPricingAdapter`).
* `OrderModule` **NON** importa `PaymentModule`: reagisce invece all'evento `PaymentCompletedEvent` tramite `OrderFulfillmentSaga` sull'`EventBus` globale.
* Risultato: **zero dipendenze circolari** (`forwardRef` non è mai necessario).

---

## 2. Anatomia Interna di un Bounded Context — Zoom su `OrderModule`

`OrderModule` è il contesto più completo perché utilizza tutti i meccanismi dell'architettura (Commands, Queries, Events, Saga, ACL verso 2 moduli e transazioni multi-tabella).

```mermaid
C4Component
    title Component Diagram — Interno del Bounded Context Order (4 Layer Clean Architecture)

    Container_Boundary(presentation, "Presentation Layer (src/order/presentation)") {
        Component(orderCtrl, "OrderController", "NestJS Controller", "Espone /orders. Valida DTO/UUID e delega a CommandBus e QueryBus. Mappa output con OrderResponseDto.fromDomain().")
    }

    Container_Boundary(application, "Application Layer (src/order/application)") {
        Component(cmdHandlers, "Command Handlers (5)", "Use Cases", "PlaceOrderHandler, ConfirmOrderHandler, ShipOrderHandler, DeliverOrderHandler, CancelOrderHandler")
        Component(qryHandlers, "Query Handlers (2)", "Read Path", "GetOrderHandler, ListOrdersHandler")
        Component(evtHandlers, "Event Handlers (5)", "Side Effects", "OrderPlaced/Confirmed/Shipped/Delivered/CancelledHandler → inviano notifiche via NOTIFICATION_SERVICE")
        Component(saga, "OrderFulfillmentSaga", "@Saga() RxJS", "Ascolta PaymentCompletedEvent e genera ConfirmOrderCommand")
        Component(ports, "Application Ports", "Interfaces + Symbol Tokens", "ORDER_REPOSITORY, CUSTOMER (CustomerPort), PRODUCT (ProductPort)")
    }

    Container_Boundary(domain, "Domain Layer (src/order/domain)") {
        Component(orderAgg, "Order Aggregate & OrderItem", "Entities", "Invarianti, calcolo totali/sconti, factory place()/reconstitute(), emissione Domain Events")
        Component(orderVos, "Value Objects & Events", "Pure TypeScript", "OrderId, OrderStatus (FSM), ShippingAddress, OrderPlaced/Confirmed/Shipped/Delivered/CancelledEvent")
    }

    Container_Boundary(infra, "Infrastructure Layer (src/order/infrastructure)") {
        Component(drizzleOrderRepo, "DrizzleOrderRepository", "Adapter", "Implementa OrderRepositoryPort. Salva orders + order_items in transazione atomica. Mappa toPersistence / toDomain.")
        Component(custAdapter, "CustomerAdapter", "ACL Adapter", "Implementa CustomerPort interrogando CUSTOMER_REPOSITORY.")
        Component(prodAdapter, "ProductAdapter", "ACL Adapter", "Implementa ProductPort interrogando PRODUCT_REPOSITORY.")
    }

    Rel(orderCtrl, cmdHandlers, "Dispatch Commands", "CommandBus")
    Rel(orderCtrl, qryHandlers, "Dispatch Queries", "QueryBus")
    Rel(saga, cmdHandlers, "Emette ConfirmOrderCommand", "CommandBus")

    Rel(cmdHandlers, orderAgg, "Crea / muta stato e chiama commit()", "In-memory")
    Rel(cmdHandlers, ports, "Dipende solo dalle interfacce Port", "DIP")
    Rel(qryHandlers, ports, "Interroga ORDER_REPOSITORY", "DIP")
    Rel(orderAgg, orderVos, "Usa Value Objects e registra eventi con apply()", "In-memory")
    Rel(orderAgg, evtHandlers, "Pubblica eventi dopo commit()", "EventBus")

    Rel(drizzleOrderRepo, ports, "Implementa OrderRepositoryPort", "Implements")
    Rel(custAdapter, ports, "Implementa CustomerPort", "Implements")
    Rel(prodAdapter, ports, "Implementa ProductPort", "Implements")
```

### La Regola della Dipendenza (Dependency Rule) in pratica

* **Presentation → Application / Domain**: `OrderController` conosce i Command/Query e chiama `OrderResponseDto.fromDomain(order)`, ma **non importa mai** `DrizzleOrderRepository` né gli adapter.
* **Application → Domain + Ports**: `PlaceOrderHandler` usa `@Inject(ORDER_REPOSITORY)`, `@Inject(CUSTOMER)`, `@Inject(PRODUCT)` tipizzati sulle interfacce Port (`OrderRepositoryPort`, `CustomerPort`, `ProductPort`). Non conosce Drizzle, Postgres, `Customer` o `Product`.
* **Infrastructure → Application Ports + Domain**: `DrizzleOrderRepository` implementa `OrderRepositoryPort` e converte le righe SQL in aggregati di dominio via `Order.reconstitute(...)`.
* **Domain → Nessuno** (eccetto lo Shared Kernel e il wrapper `AggregateRoot`): zero dipendenze da ORM, HTTP o database.

---

## 3. Zoom su `PaymentModule`, `ProductModule` e `CustomerModule`

```mermaid
C4Component
    title Component Diagram — Payment, Product e Customer (Ports & Swappable Adapters)

    Container_Boundary(payment, "PaymentModule") {
        Component(payCtrl, "PaymentController", "Presentation", "POST /payments e POST /payments/webhook (usa @RawBody)")
        Component(payUseCases, "CreatePayment & ConfirmPayment", "Application", "Controlla idempotenza, orchestra checkout e conferma pagamento")
        Component(payDomain, "Payment Aggregate", "Domain", "Payment.initiate(), startCheckout(), complete() → PaymentCompletedEvent")
        Component(payRepo, "DrizzlePaymentRepository", "Infra Adapter", "Implementa PAYMENT_REPOSITORY")
        Component(stripeAdp, "StripePaymentAdapter", "Infra Adapter", "Implementa PAYMENT_GATEWAY (Stripe SDK o Mock)")
        Component(pricingAdp, "OrderPricingAdapter", "Infra ACL Adapter", "Implementa ORDER_PRICING leggendo ORDER_REPOSITORY")
    }

    Container_Boundary(product, "ProductModule") {
        Component(prodCtrl, "ProductsController", "Presentation", "CRUD + filtri isActive/minPrice/maxPrice")
        Component(prodApp, "Product Commands & Queries", "Application", "Create/Delete Product, Get/List Product")
        Component(prodFactory, "PRODUCT_REPOSITORY Factory", "NestJS useFactory", "Sceglie a runtime in base a env DATABASE")
        Component(drizzleProd, "DrizzleProductRepository", "Infra Adapter", "Persistenza PostgreSQL")
        Component(mongoProd, "MongoProductRepository", "Infra Adapter", "Persistenza MongoDB")
    }

    Container_Boundary(customer, "CustomerModule") {
        Component(custCtrl, "CustomerController", "Presentation", "POST/GET/DELETE /customers")
        Component(custApp, "Customer Handlers & Events", "Application", "Register/Delete, Get/List, CustomerRegisteredHandler")
        Component(notifFactory, "NOTIFICATION_SERVICE Factory", "NestJS useFactory", "Sceglie in base a SMTP_HOST")
        Component(smtpAdp, "NodemailerEmailAdapter", "Infra Adapter", "Invio email reale via SMTP")
        Component(consoleAdp, "ConsoleNotificationAdapter", "Infra Adapter", "Log delle notifiche su console")
    }

    Rel(payCtrl, payUseCases, "CommandBus")
    Rel(payCtrl, stripeAdp, "Verifica webhook (PAYMENT_GATEWAY)")
    Rel(payUseCases, payDomain, "Mutazione stato")
    Rel(payUseCases, payRepo, "PAYMENT_REPOSITORY")
    Rel(payUseCases, stripeAdp, "PAYMENT_GATEWAY")
    Rel(payUseCases, pricingAdp, "ORDER_PRICING")

    Rel(prodCtrl, prodApp, "CommandBus / QueryBus")
    Rel(prodApp, prodFactory, "PRODUCT_REPOSITORY")
    Rel(prodFactory, drizzleProd, "DATABASE !== 'mongodb'")
    Rel(prodFactory, mongoProd, "DATABASE === 'mongodb'")

    Rel(custCtrl, custApp, "CommandBus / QueryBus")
    Rel(custApp, notifFactory, "NOTIFICATION_SERVICE")
    Rel(notifFactory, smtpAdp, "Se SMTP_HOST configurato")
    Rel(notifFactory, consoleAdp, "Fallback senza SMTP")
```

### Tabella riassuntiva dei Token di Dependency Injection (Ports → Adapters)

| Token (`Symbol`) | Modulo Dichiarante | Interfaccia Port | Adapter Concrete | Strategia di Binding |
| :--- | :--- | :--- | :--- | :--- |
| `CUSTOMER_REPOSITORY` | `CustomerModule` | `CustomerRepositoryPort` | `DrizzleCustomerRepository` | `useClass` (esportato) |
| `NOTIFICATION_SERVICE` | `CustomerModule` | `NotificationPort` | `NodemailerEmailAdapter` / `ConsoleNotificationAdapter` | `useFactory` su `SMTP_HOST` (esportato) |
| `PRODUCT_REPOSITORY` | `ProductModule` | `ProductRepository` | `DrizzleProductRepository` / `MongoProductRepository` | `useFactory` su `DATABASE` (esportato) |
| `ORDER_REPOSITORY` | `OrderModule` | `OrderRepositoryPort` | `DrizzleOrderRepository` | `useClass` (esportato) |
| `CUSTOMER` | `OrderModule` | `CustomerPort` | `CustomerAdapter` | `useClass` (privato del modulo) |
| `PRODUCT` | `OrderModule` | `ProductPort` | `ProductAdapter` | `useClass` (privato del modulo) |
| `PAYMENT_REPOSITORY` | `PaymentModule` | `PaymentRepository` | `DrizzlePaymentRepository` | `useClass` |
| `PAYMENT_GATEWAY` | `PaymentModule` | `PaymentGatewayPort` | `StripePaymentAdapter` | `useClass` |
| `ORDER_PRICING` | `PaymentModule` | `OrderPricingPort` | `OrderPricingAdapter` | `useClass` |
| `DRIZZLE` | `DrizzleModule` (`@Global`) | `DrizzleDB` | `DrizzleProvider` | `useFactory` async |
| `MONGO_DB` | `MongoModule` (`@Global`) | `Db` | `MongoProvider` | `useFactory` async |

---

## 4. Zoom sul Frontend Angular 19 (`frontend/src/app/`)

Il frontend applica gli stessi 4 layer della Clean Architecture (Domain puro, Application con Port/Use Case/Signal Facade, Infrastructure con HTTP Adapter e Interceptor, Presentation con Standalone Components).

```mermaid
C4Component
    title Component Diagram — Clean Shop Web (Angular 19 DDD + Signals)

    Container_Boundary(web, "Clean Shop Web (frontend/src/app)") {
        Component(shell, "App Shell & Shared UI", "Presentation", "AppComponent, TopBarComponent, HttpInspectorComponent, ToastContainerComponent")
        Component(prodCtx, "Product Context", "Bounded Context", "CatalogPageComponent → ProductFacade → Load/Create/DeleteUseCase → PRODUCT_GATEWAY_PORT → HttpProductAdapter")
        Component(custCtx, "Customer Context", "Bounded Context", "CustomersPageComponent → CustomerFacade → Load/Register/DeleteUseCase → CUSTOMER_GATEWAY_PORT → HttpCustomerAdapter")
        Component(orderCtx, "Order & Cart Context", "Bounded Context", "OrdersPageComponent, CartDrawerComponent → OrderFacade, CartFacade → PlaceOrder/TransitionOrderUseCase → ORDER_GATEWAY_PORT → HttpOrderAdapter")
        Component(payCtx, "Payment & Events Context", "Bounded Context", "EventsPageComponent → PaymentEventsFacade → CreatePayment/SimulateWebhookUseCase → PAYMENT_GATEWAY_PORT → HttpPaymentAdapter")
        Component(sharedWeb, "Shared Kernel & HTTP Trace", "frontend/src/app/shared/", "Money, UniqueId, DomainError (Pure TS) + httpTraceInterceptor + HttpTraceStore")
    }

    Rel(shell, prodCtx, "Router /shop")
    Rel(shell, orderCtx, "Router /manage/orders & CartDrawer")
    Rel(shell, custCtx, "Router /manage/customers")
    Rel(shell, payCtx, "Router /manage/events")
    Rel(payCtx, orderCtx, "Ricarica ordini dopo Webhook Saga", "OrderFacade")
    Rel(prodCtx, sharedWeb, "Usa Money, UniqueId e tracciamento HTTP")
    Rel(custCtx, sharedWeb, "Usa UniqueId, DomainError e tracciamento HTTP")
    Rel(orderCtx, sharedWeb, "Usa Money, UniqueId, DomainError e tracciamento HTTP")
    Rel(payCtx, sharedWeb, "Usa Money, UniqueId e tracciamento HTTP")
```

### Binding `InjectionToken` del Frontend ([`frontend/src/app/app.config.ts`](../frontend/src/app/app.config.ts))

| `InjectionToken` | Interfaccia Port | Adapter HTTP | File Sorgente |
| :--- | :--- | :--- | :--- |
| `PRODUCT_GATEWAY_PORT` | `ProductGatewayPort` | `HttpProductAdapter` | [`http-product.adapter.ts`](../frontend/src/app/product/infrastructure/http-product.adapter.ts) |
| `CUSTOMER_GATEWAY_PORT` | `CustomerGatewayPort` | `HttpCustomerAdapter` | [`http-customer.adapter.ts`](../frontend/src/app/customer/infrastructure/http-customer.adapter.ts) |
| `ORDER_GATEWAY_PORT` | `OrderGatewayPort` | `HttpOrderAdapter` | [`http-order.adapter.ts`](../frontend/src/app/order/infrastructure/http-order.adapter.ts) |
| `PAYMENT_GATEWAY_PORT` | `PaymentGatewayPort` | `HttpPaymentAdapter` | [`http-payment.adapter.ts`](../frontend/src/app/payment/infrastructure/http-payment.adapter.ts) |

---

> Prossimo livello: [`c4-4-code-and-domain.md`](./c4-4-code-and-domain.md) — esplora il Class Diagram del dominio, le macchine a stati finiti e i pattern a livello di codice. Per la scheda dedicata ad Angular vedi [`study/06-angular-ddd-essentials.md`](./study/06-angular-ddd-essentials.md).

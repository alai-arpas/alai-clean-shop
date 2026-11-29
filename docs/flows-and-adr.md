# Flussi End-to-End (Sequence Diagrams) & Decisioni Architetturali (ADR)

**Navigazione:** [Indice](./README.md) · [C4-1 Context](./c4-1-context.md) · [C4-2 Container](./c4-2-container.md) · [C4-3 Components](./c4-3-components.md) · [C4-4 Code](./c4-4-code-and-domain.md) · **Flussi & ADR** · [Guida Studio](./study-guide.md) · [01 TS](./study/01-typescript-essentials.md) · [02 NestJS](./study/02-nestjs-essentials.md) · [03 DDD](./study/03-ddd-essentials.md) · [04 Clean Arch](./study/04-clean-architecture-essentials.md) · [05 Mappa & Lab](./study/05-mappa-concetti-e-laboratorio.md) · [06 Angular](./study/06-angular-ddd-essentials.md)

Questo documento traccia dinamicamente i flussi principali attraverso tutti i layer (Presentation → Application → Domain → Infrastructure) e raccoglie le **Decisioni Architetturali (ADR)** e le **osservazioni critiche** sul repository.

---

## 1. Flusso End-to-End — Registrazione Cliente (`POST /customers`)

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant Ctrl as CustomerController<br/>(Presentation)
    participant Bus as CommandBus<br/>(@nestjs/cqrs)
    participant Handler as RegisterCustomerHandler<br/>(Application)
    participant Domain as Customer & Email<br/>(Domain)
    participant Repo as DrizzleCustomerRepository<br/>(Infrastructure)
    participant EBus as EventBus
    participant EvtH as CustomerRegisteredHandler<br/>(Application)
    participant Notif as Nodemailer / Console Adapter<br/>(Infrastructure)

    Client->>Ctrl: POST /customers { email, firstName, lastName, phone }
    Note over Ctrl: ValidationPipe (whitelist: true) valida RegisterCustomerDto
    Ctrl->>Bus: execute(new RegisterCustomerCommand(...))
    Bus->>Handler: execute(command)
    Handler->>Domain: Email.create(command.email)
    Handler->>Repo: findByEmail(email)
    alt Email già registrata
        Handler-->>Client: throw ApplicationException(CONFLICT) → HTTP 409
    end
    Handler->>Domain: Customer.register(email, firstName, lastName, phone)
    Note over Domain: Genera CustomerId, crea aggregato,<br/>chiama apply(CustomerRegisteredEvent)
    Handler->>Handler: eventPublisher.mergeObjectContext(customer)
    Handler->>Repo: save(customer)
    Handler->>Domain: customer.commit()
    Domain->>EBus: pubblica CustomerRegisteredEvent
    EBus->>EvtH: handle(event)
    EvtH->>Notif: sendNotification({ recipientId, subject: "Welcome", ... })
    Notif->>Repo: findById(CustomerId) per risolvere email
    Notif-->>Client: Email SMTP (o log su Console se SMTP non configurato)
    Ctrl-->>Client: HTTP 201 Created
```

---

## 2. Flusso End-to-End — Creazione Ordine con ACL Cross-Context (`POST /orders`)

Dimostra come `Order` verifica l'esistenza di `Customer` e `Product` tramite **Anti-Corruption Layer** senza accoppiare la propria Application agli altri moduli.

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant Ctrl as OrderController
    participant Handler as PlaceOrderHandler
    participant CustACL as CustomerAdapter<br/>(CustomerPort)
    participant ProdACL as ProductAdapter<br/>(ProductPort)
    participant OrderAgg as Order & OrderItem<br/>(Domain)
    participant Repo as DrizzleOrderRepository
    participant EBus as EventBus
    participant EvtH as OrderPlacedHandler

    Client->>Ctrl: POST /orders { customerId, items[], shipping... }
    Ctrl->>Handler: CommandBus.execute(PlaceOrderCommand)
    Handler->>CustACL: exists(customerId)
    Note over CustACL: Interroga CUSTOMER_REPOSITORY<br/>di CustomerModule
    alt Cliente inesistente
        Handler-->>Client: ApplicationException(NOT_FOUND) → HTTP 404
    end
    loop Per ogni item nell'ordine
        Handler->>ProdACL: exists(item.productId)
        Note over ProdACL: Interroga PRODUCT_REPOSITORY<br/>(Drizzle o MongoDB)
        alt Prodotto inesistente
            Handler-->>Client: ApplicationException(NOT_FOUND) → HTTP 404
        end
    end
    Handler->>OrderAgg: OrderItem.create(...) + ShippingAddress.create(...)
    Handler->>OrderAgg: Order.place(customerId, items, shippingAddress)
    Note over OrderAgg: Verifica items.length > 0,<br/>status = pending,<br/>apply(OrderPlacedEvent)
    Handler->>Handler: mergeObjectContext(order)
    Handler->>Repo: save(order)
    Note over Repo: Transazione SQL atomica:<br/>UPSERT orders + UPSERT order_items<br/>+ DELETE item rimossi
    Handler->>OrderAgg: order.commit()
    OrderAgg->>EBus: OrderPlacedEvent
    EBus->>EvtH: handle(event) → invia notifica "Order Confirmation"
    Ctrl-->>Client: HTTP 201 Created
```

---

## 3. Flusso End-to-End — Pagamento Stripe, Webhook Asincrono e Saga Cross-Module

Questo è il flusso più sofisticato dell'intero progetto: collega **Payment → Stripe → Webhook → PaymentCompletedEvent → OrderFulfillmentSaga → Order → Admin Notification**.

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant PayCtrl as PaymentController
    participant CreateH as CreatePaymentHandler
    participant PricingACL as OrderPricingAdapter<br/>(OrderPricingPort)
    participant PayAgg as Payment<br/>(Domain)
    participant StripeAdp as StripePaymentAdapter
    participant PayRepo as DrizzlePaymentRepository
    participant Stripe as Stripe (Esterno)
    participant ConfirmPayH as ConfirmPaymentHandler
    participant Saga as OrderFulfillmentSaga<br/>(OrderModule)
    participant ConfirmOrdH as ConfirmOrderHandler
    participant OrdAgg as Order<br/>(Domain)
    participant OrdEvtH as OrderConfirmedHandler

    rect rgb(235, 245, 255)
        Note over Client,Stripe: FASE A — Inizio Checkout (Sincrona)
        Client->>PayCtrl: POST /payments { orderId, successUrl, cancelUrl }
        PayCtrl->>CreateH: CreatePaymentCommand
        CreateH->>PayRepo: findByOrderId(orderId)
        alt Già pagato (existing.isSucceeded())
            CreateH-->>Client: ApplicationException(CONFLICT) → HTTP 409
        end
        CreateH->>PricingACL: getOrderPricing(orderId)
        Note over PricingACL: Legge ORDER_REPOSITORY e traduce in { total, lines }
        CreateH->>PayAgg: Payment.initiate(orderId, pricing.total) [o riusa existing]
        CreateH->>StripeAdp: createCheckoutSession(lines, { orderId, paymentId }, urls)
        StripeAdp->>Stripe: checkout.sessions.create(...)
        Stripe-->>StripeAdp: { id, url }
        CreateH->>PayAgg: payment.startCheckout() [pending → processing]
        CreateH->>PayRepo: save(payment)
        CreateH->>PayAgg: payment.commit()
        CreateH-->>Client: { paymentId, checkoutUrl }
    end

    rect rgb(238, 250, 238)
        Note over Stripe,OrdEvtH: FASE B — Conferma Webhook e Orchestrazione Saga (Asincrona)
        Client->>Stripe: Completa pagamento sulla Checkout Page
        Stripe->>PayCtrl: POST /payments/webhook (rawBody + stripe-signature)
        PayCtrl->>StripeAdp: constructWebhookEvent(payload, signature)
        Note over PayCtrl: Evento: checkout.session.completed<br/>Estrae metadata.paymentId e payment_intent
        PayCtrl->>ConfirmPayH: ConfirmPaymentCommand(paymentId, gatewayTransactionId)
        ConfirmPayH->>PayRepo: findById(paymentId)
        alt Idempotenza: payment.status.isSucceeded()
            ConfirmPayH-->>PayCtrl: return (no-op sicuro su retry webhook)
        end
        ConfirmPayH->>PayAgg: mergeObjectContext + tracked.complete(txId)
        Note over PayAgg: processing → succeeded<br/>apply(PaymentCompletedEvent)
        ConfirmPayH->>PayRepo: save(tracked)
        ConfirmPayH->>PayAgg: tracked.commit()
        PayAgg->>Saga: EventBus → PaymentCompletedEvent
        Saga->>ConfirmOrdH: RxJS map() → ConfirmOrderCommand(event.orderId)
        ConfirmOrdH->>OrdAgg: carica Order + mergeObjectContext + trackedOrder.confirm()
        Note over OrdAgg: pending → confirmed<br/>apply(OrderConfirmedEvent)
        ConfirmOrdH->>ConfirmOrdH: orderRepository.save(trackedOrder) + commit()
        OrdAgg->>OrdEvtH: EventBus → OrderConfirmedEvent
        OrdEvtH->>OrdEvtH: NOTIFICATION_SERVICE → email "Order Ready to Ship" all'Admin
    end
```

---

## 4. Flusso End-to-End — Read Path CQRS (`GET /orders/:id`)

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant Ctrl as OrderController
    participant QBus as QueryBus
    participant Handler as GetOrderHandler
    participant Repo as DrizzleOrderRepository
    participant DTO as OrderResponseDto

    Client->>Ctrl: GET /orders/:id
    Note over Ctrl: ParseUUIDPipe valida il formato UUID
    Ctrl->>QBus: execute(new GetOrderQuery(id))
    QBus->>Handler: execute(query)
    Handler->>Repo: findById(new OrderId(query.id))
    Note over Repo: Query relazionale with: { items: true }<br/>→ Order.reconstitute(...)
    alt Ordine non trovato
        Handler-->>Client: ApplicationException(NOT_FOUND) → HTTP 404
    end
    Handler-->>Ctrl: Order (Aggregate Root)
    Ctrl->>DTO: OrderResponseDto.fromDomain(order)
    DTO-->>Client: HTTP 200 JSON (totalAmount, itemCount, items[], shipping...)
```

---

## 5. Registro delle Decisioni Architetturali (ADR) & Analisi Critica

### ADR-01 — Modular Monolith con Bounded Context verticali
* **Scelta**: organizzare `src/` per dominio (`customers`, `product`, `order`, `payment`) anziché per layer tecnici globali (`controllers/`, `services/`, `entities/`).
* **Pro**: alta coesione locale, bassa frizione cognitiva, possibilità futura di estrarre un modulo in un microservizio.
* **Contro**: leggermente più boilerplate (Port, Adapter, DTO dedicati) rispetto a un CRUD NestJS classico.

### ADR-02 — CQRS "pragmatico" con Shared Model
* **Scelta**: separare `CommandBus` e `QueryBus` con handler dedicati, ma riutilizzare gli stessi repository e aggregati di dominio (`Order.reconstitute`) anche in lettura.
* **Pro**: evita di mantenere due schemi o query SQL duplicate finché i volumi di lettura non lo richiedono.
* **Evoluzione in produzione**: introdurre read-model dedicati (proiezioni SQL/view o viste materializzate) direttamente nei `QueryHandler` senza toccare il Dominio.

### ADR-03 — Orchestrazione Cross-Context tramite Saga RxJS in-process
* **Scelta**: `OrderFulfillmentSaga` trasforma `PaymentCompletedEvent` in `ConfirmOrderCommand` senza accoppiare `PaymentModule` a `OrderModule`.
* **Limite in produzione**: `paymentRepository.save()` e `payment.commit()` non sono atomici. Un crash tra le due righe lascerebbe il pagamento `succeeded` su DB e l'ordine bloccato in `pending`.
* **Evoluzione in produzione**: adottare il **Transactional Outbox Pattern** (salvare l'evento nella stessa transazione SQL dell'aggregato e pubblicarlo con un relay/broker tipo Kafka o RabbitMQ).

### ADR-04 — Valori monetari in centesimi (`Money` Value Object)
* **Scelta**: `Money` gestisce arrotondamento e valuta in dominio, mentre PostgreSQL e MongoDB salvano interi in centesimi (`toCents()`).
* **Pro**: elimina errori di arrotondamento IEEE-754 e somme accidentali tra valute differenti (`USD` + `EUR`).

---

## 6. Mappa delle Piccole Imperfezioni / Leak nel Codice Originale

Utile da tenere a mente durante lo studio del corso o per un eventuale refactoring:

1. **Leak Stripe nel Presentation Layer ([`src/payment/presentation/payment.controller.ts`](../src/payment/presentation/payment.controller.ts))**: `PaymentController` inietta direttamente `PAYMENT_GATEWAY` e ispeziona campi specifici di Stripe (`checkout.session.completed`, `session.payment_intent`). In una Clean Architecture rigorosa, l'adapter dovrebbe tradurre il webhook in un oggetto neutro del layer Application.
2. **Posizionamento file fuori contesto**:
   * `CustomerRegisteredEvent` si trova in [`src/product/domain/events/customer-registered.event.ts`](../src/product/domain/events/customer-registered.event.ts) pur essendo emesso da `Customer` e gestito in `customers`.
   * `PaymentGatewayPort` si trova in [`src/payment/ports/payment-gateway.port.ts`](../src/payment/ports/payment-gateway.port.ts) invece di [`src/payment/application/ports/`](../src/payment/application/ports).
3. **Bypass del wrapper `AggregateRoot`**: [`src/payment/domain/entities/payment.entity.ts`](../src/payment/domain/entities/payment.entity.ts) importa `AggregateRoot` direttamente da `@nestjs/cqrs` anziché dal wrapper [`src/shared/domain/aggregate-root.ts`](../src/shared/domain/aggregate-root.ts).
4. **Accoppiamento diretto su `NOTIFICATION_SERVICE`**: gli Event Handler di `order` importano `NOTIFICATION_SERVICE` direttamente da [`src/customers/application/ports/notification.port.ts`](../src/customers/application/ports/notification.port.ts) invece di passare per uno Shared Kernel o una Port propria del contesto `order`.
5. **Micro-bug didattici noti**:
   * `Money.isGreaterThan()` ([`src/shared/domain/value-objects/money.vo.ts`](../src/shared/domain/value-objects/money.vo.ts)) usa `>=` invece di `>` (impedendo uno sconto esatto del 100%).
   * `Money.assertSameCurrency()` stampa `${this.currency} vs ${this.currency}` invece di `${this.currency} vs ${other.currency}`.
   * `CreatePaymentHandler` lancia `ApplicationException` senza specificare `ApplicationExceptionCode.NOT_FOUND` quando l'ordine non esiste (restituendo `400` invece di `404`).
   * `OrderDeliveredHandler` ([`src/order/application/events/order-delivered.handler.ts`](../src/order/application/events/order-delivered.handler.ts)) tipizza il parametro `handle(event: OrderShippedEvent)` invece di `OrderDeliveredEvent` (funziona a runtime solo perché entrambi espongono `orderId` e `customerId`).

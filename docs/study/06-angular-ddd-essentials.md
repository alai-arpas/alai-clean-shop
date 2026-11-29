# 06 — Angular 19 + DDD & Clean Architecture (Guida Essenziale)

**Navigazione:** [Indice](../README.md) · [C4-1 Context](../c4-1-context.md) · [C4-2 Container](../c4-2-container.md) · [C4-3 Components](../c4-3-components.md) · [C4-4 Code](../c4-4-code-and-domain.md) · [Flussi & ADR](../flows-and-adr.md) · [Guida Studio](../study-guide.md) · [01 TS](./01-typescript-essentials.md) · [02 NestJS](./02-nestjs-essentials.md) · [03 DDD](./03-ddd-essentials.md) · [04 Clean Arch](./04-clean-architecture-essentials.md) · [05 Mappa & Lab](./05-mappa-concetti-e-laboratorio.md) · **06 Angular**

Questa scheda spiega come i concetti di **DDD** e **Clean Architecture** già visti nel backend NestJS siano stati applicati in modo simmetrico nel frontend **Angular 19** (`frontend/src/app/`), usando **Standalone Components**, **Angular Signals**, **Facade**, **Use Case** e **Ports & Adapters** con `InjectionToken`.

---

## 1. Mappa Speculare: NestJS Backend ↔ Angular Frontend

Uno dei vantaggi più grandi di usare TypeScript su entrambi i lati è che i confini architetturali si rispecchiano 1:1.

| Concetto DDD / Clean Arch | Backend NestJS (`src/`) | Frontend Angular (`frontend/src/app/`) |
| :--- | :--- | :--- |
| **Shared Kernel (`Money`, `UniqueId`)** | [`src/shared/domain/value-objects/money.vo.ts`](../../src/shared/domain/value-objects/money.vo.ts) | [`frontend/src/app/shared/domain/money.vo.ts`](../../frontend/src/app/shared/domain/money.vo.ts) |
| **Domain Purity (0 import framework)** | Nessun import da `@nestjs/*` in `domain/` | Nessun import da `@angular/*` in `domain/` |
| **Value Object FSM (`OrderStatus`)** | [`src/order/domain/value-objects/order-status.vo.ts`](../../src/order/domain/value-objects/order-status.vo.ts) | [`frontend/src/app/order/domain/order-status.vo.ts`](../../frontend/src/app/order/domain/order-status.vo.ts) |
| **Aggregate Root (`Order`)** | [`src/order/domain/entities/order.entity.ts`](../../src/order/domain/entities/order.entity.ts) | [`frontend/src/app/order/domain/order.entity.ts`](../../frontend/src/app/order/domain/order.entity.ts) |
| **Port + DI Token** | `Symbol('ORDER_REPOSITORY')` in [`order.repository.port.ts`](../../src/order/application/ports/order.repository.port.ts) | `new InjectionToken<OrderGatewayPort>()` in [`order.gateway.port.ts`](../../frontend/src/app/order/application/ports/order.gateway.port.ts) |
| **Use Case (Application Layer)** | `PlaceOrderHandler` (`@CommandHandler`) | [`PlaceOrderUseCase`](../../frontend/src/app/order/application/use-cases/place-order.use-case.ts) |
| **Stato Reattivo / Orchestrazione UI** | Stateless (stato sul database) | **Signal Facade**: [`OrderFacade`](../../frontend/src/app/order/application/facades/order.facade.ts), [`CartFacade`](../../frontend/src/app/order/application/facades/cart.facade.ts) |
| **Infrastructure Adapter** | [`JsonOrderRepository`](../../src/order/infrastructure/adapters/json-order.repository.ts) / `DrizzleOrderRepository` | [`HttpOrderAdapter`](../../frontend/src/app/order/infrastructure/http-order.adapter.ts) |
| **Composition Root (DI Wiring)** | [`OrderModule`](../../src/order/order.module.ts) (`useClass` / `useFactory`) | [`app.config.ts`](../../frontend/src/app/app.config.ts) (`provide: TOKEN, useExisting: Adapter`) |
| **Presentation Layer** | [`OrderController`](../../src/order/presentation/order.controller.ts) | [`OrdersPageComponent`](../../frontend/src/app/order/presentation/orders-page.component.ts) |
| **Cross-Cutting HTTP Observability** | `DomainExceptionFilter` | [`httpTraceInterceptor`](../../frontend/src/app/shared/infrastructure/http-trace.interceptor.ts) + [`HttpInspectorComponent`](../../frontend/src/app/shared/presentation/http-inspector.component.ts) |

---

## 2. I 5 Concetti Essenziali di Angular 19 nel Progetto

### A. Standalone Components & Control Flow (`@if`, `@for`)
In Angular moderno **non esistono più gli `NgModule`** per dichiarare i componenti. Ogni componente è `standalone: true`, importa solo ciò che usa e imposta `ChangeDetectionStrategy.OnPush`:

* Esempio: [`CatalogPageComponent`](../../frontend/src/app/product/presentation/catalog-page.component.ts)
* Il template usa la sintassi nativa `@if (...)`, `@for (item of list(); track item.id)` invece delle vecchie direttive `*ngIf` / `*ngFor`.
* Riferimento ufficiale: [Angular Standalone Components](https://angular.dev/guide/components/importing) · [Control Flow](https://angular.dev/guide/templates/control-flow)

### B. Angular Signals (`signal`, `computed`, `effect`)
Al posto di `BehaviorSubject` + `async pipe` o di librerie boilerplate come NgRx, lo stato applicativo vive in **Signal** esposti in sola lettura (`.asReadonly()`) dalle **Facade**:

* **`signal<T>(initial)`**: cella di stato mutabile internamente (`_products.set(...)`, `_products.update(...)`), esposta solo come `readonly products = this._products.asReadonly()`.
* **`computed(() => ...)`**: valore derivato memoizzato che si ricalcola automaticamente solo quando cambiano i signal da cui dipende (es. `CartFacade.subtotal()`, `CartFacade.total()`, `ProductFacade.filteredProducts()`, `OrderFacade.countsByStatus()`).
* **`effect(() => ...)`**: reazione dichiarativa usata con parsimonia (es. in [`CartDrawerComponent`](../../frontend/src/app/order/presentation/cart-drawer.component.ts) per pre-selezionare il primo cliente disponibile).
* File chiave: [`CartFacade`](../../frontend/src/app/order/application/facades/cart.facade.ts) · [`ProductFacade`](../../frontend/src/app/product/application/facades/product.facade.ts)
* Riferimento ufficiale: [Angular Signals Guide](https://angular.dev/guide/signals)

### C. Dependency Inversion con `InjectionToken` e `inject()`
Esattamente come NestJS usa `Symbol` perché le `interface` TypeScript spariscono a runtime, Angular usa **`InjectionToken<T>`**:

1. Il layer **Application** definisce il contratto (`ProductGatewayPort`) e il token (`PRODUCT_GATEWAY_PORT`):
   [`product.gateway.port.ts`](../../frontend/src/app/product/application/ports/product.gateway.port.ts)
2. Lo **Use Case** inietta il token con `inject(PRODUCT_GATEWAY_PORT)`, senza importare `HttpClient` né `HttpProductAdapter`:
   [`create-product.use-case.ts`](../../frontend/src/app/product/application/use-cases/create-product.use-case.ts)
3. Il **Composition Root** ([`app.config.ts`](../../frontend/src/app/app.config.ts)) lega il token all'adapter concreto (`HttpProductAdapter`). Per cambiare backend o iniettare un mock nei test, basta sostituire il binding nel Composition Root!
* Riferimento ufficiale: [Angular Dependency Injection](https://angular.dev/guide/di)

### D. Facade + Dedicated Use Cases
Perché separare **Use Case** e **Facade**?

* **Use Case** (es. [`PlaceOrderUseCase`](../../frontend/src/app/order/application/use-cases/place-order.use-case.ts), [`TransitionOrderUseCase`](../../frontend/src/app/order/application/use-cases/transition-order.use-case.ts)): contiene la logica applicativa di **una singola azione** (valida Value Object come `ShippingAddress`, `Email`, `Sku`, `OrderStatus`, poi invoca il Gateway Port). È privo di stato UI.
* **Facade** (es. [`OrderFacade`](../../frontend/src/app/order/application/facades/order.facade.ts), [`PaymentEventsFacade`](../../frontend/src/app/payment/application/facades/payment-events.facade.ts)): è l'unico punto di contatto per i componenti UI. Tiene i Signal (`loading`, `error`, `orders`, `statusFilter`), invoca gli Use Case e mostra i toast di feedback.
* I **Componenti** (`presentation/`) restano sottili e leggibili: rendono l'interfaccia e inoltrano gli eventi dell'utente alla Facade.

### E. Functional `HttpInterceptorFn` & Lazy Routing
* [`httpTraceInterceptor`](../../frontend/src/app/shared/infrastructure/http-trace.interceptor.ts) intercetta **ogni** chiamata HTTP fatta dagli Adapter infrastrutturali e la registra in [`HttpTraceStore`](../../frontend/src/app/shared/application/http-trace.store.ts), alimentando il pannello **HTTP Inspector** in tempo reale senza sporcare nessuno Use Case.
* [`app.routes.ts`](../../frontend/src/app/app.routes.ts) carica in lazy loading le 4 viste (`/shop`, `/manage/orders`, `/manage/customers`, `/manage/events`), scegliendo prefissi che **non entrano mai in collisione** con gli endpoint REST di NestJS (`/products`, `/orders`, `/customers`, `/payments`).
* Riferimento ufficiale: [Angular HTTP Interceptors](https://angular.dev/guide/http/interceptors) · [Angular Router](https://angular.dev/guide/routing)

---

## 3. Laboratorio Pratico: 3 Esperimenti da Provare nell'App Angular

1. **Test della Macchina a Stati (FSM) Client vs Server**:
   * Vai in **Ordini** (`/manage/orders`), crea un ordine dal Catalogo (`In attesa`), poi prova a cliccare `Spedisci`: è disabilitato dal Value Object client [`OrderStatus`](../../frontend/src/app/order/domain/order-status.vo.ts).
   * Attiva la spunta **"Permetti test transizioni non valide"** e clicca `Spedisci` su un ordine `In attesa`: [`TransitionOrderUseCase`](../../frontend/src/app/order/application/use-cases/transition-order.use-case.ts) bypassa il controllo client, il backend NestJS risponde **`HTTP 400`** tramite `DomainExceptionFilter`, e puoi ispezionare la risposta JSON nell'**HTTP Inspector**.
2. **Test della Saga Event-Driven (`PaymentCompletedEvent` → `OrderFulfillmentSaga`)**:
   * Su un ordine `In attesa`, clicca **Avvia Pagamento** (`POST /payments`), poi **Simula Webhook Stripe (Saga)** (`POST /payments/webhook`).
   * [`PaymentEventsFacade`](../../frontend/src/app/payment/application/facades/payment-events.facade.ts) ricarica ordini, pagamenti e notifiche: vedrai lo stato passare automaticamente a **Confermato** e comparire `OrderConfirmedEvent` nella pagina **Eventi** (`/manage/events`).
3. **Verifica della Purezza del Dominio con Unit Test (`node:test`)**:
   * I file in `frontend/src/app/*/domain/*.test.ts` (`money.vo.test.ts`, `product.domain.test.ts`, `customer.domain.test.ts`, `order.domain.test.ts`) girano direttamente in Node.js **senza avviare Angular né il browser**, dimostrando concretamente che il Domain Layer è 100% indipendente dal framework.

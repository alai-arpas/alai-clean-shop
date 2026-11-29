# Guida allo Studio — TypeScript, NestJS, DDD e Clean Architecture

**Navigazione:** [Indice](./README.md) · [C4-1 Context](./c4-1-context.md) · [C4-2 Container](./c4-2-container.md) · [C4-3 Components](./c4-3-components.md) · [C4-4 Code](./c4-4-code-and-domain.md) · [Flussi & ADR](./flows-and-adr.md) · **Guida Studio** · [01 TS](./study/01-typescript-essentials.md) · [02 NestJS](./study/02-nestjs-essentials.md) · [03 DDD](./study/03-ddd-essentials.md) · [04 Clean Arch](./study/04-clean-architecture-essentials.md) · [05 Mappa & Lab](./study/05-mappa-concetti-e-laboratorio.md) · [06 Angular](./study/06-angular-ddd-essentials.md)

Questa guida trasforma il repository **Clean Shop** in un percorso di studio progressivo in **4 pilastri**. Ogni sezione ti indica **quali file leggere in ordine** (anche comodamente da iPad), **cosa osservare** e **perché** è scritto così, fino a una serie di **esercizi pratici graduati** da svolgere quando tornerai al computer.

---

## Ordine Consigliato di Lettura del Codice

Non leggere i file in ordine alfabetico! Segui questa progressione di complessità crescente:

```mermaid
flowchart LR
    S1["1. Shared Kernel<br/>(TypeScript puro)"] --> S2["2. ProductModule<br/>(CRUD + Factory DI)"]
    S2 --> S3["3. CustomerModule<br/>(Domain Event + Notifiche)"]
    S3 --> S4["4. OrderModule<br/>(Aggregate + FSM + ACL)"]
    S4 --> S5["5. PaymentModule + Saga<br/>(Webhook + Event-Driven)"]
```

1. **[`src/shared/domain/`](../src/shared/domain)** — zero NestJS (tranne il wrapper `AggregateRoot`): impari i mattoni TypeScript del DDD.
2. **[`src/product/`](../src/product)** — il modulo più lineare: impari il flusso `Controller → Command/Query → Handler → Repository` e lo scambio tra Postgres e MongoDB.
3. **[`src/customers/`](../src/customers)** — introduce il primo Domain Event (`CustomerRegisteredEvent`) e il `NotificationPort`.
4. **[`src/order/`](../src/order)** — il cuore del DDD: Aggregate Root con entità figlia (`OrderItem`), macchina a stati (`OrderStatus`), ACL cross-modulo (`CustomerAdapter`, `ProductAdapter`) e transazioni SQL.
5. **[`src/payment/`](../src/payment) + `OrderFulfillmentSaga`** — integrazione esterna (Stripe Webhook, `rawBody`), idempotenza e coordinamento asincrono tra Bounded Context.

---

## Pilastro 1 — TypeScript Applicato all'Architettura

Molti corsi insegnano TypeScript come "JavaScript con i tipi". Qui invece vedi come **il type system modella le regole di business e impedisce errori a compile-time**.

### Concetti da studiare e dove vederli nel repo

| Concetto TypeScript | File da leggere | Cosa imparare |
| :--- | :--- | :--- |
| **`private constructor` + Factory statiche** | [`src/customers/domain/value-objects/email.vo.ts`](../src/customers/domain/value-objects/email.vo.ts)<br>[`src/shared/domain/value-objects/money.vo.ts`](../src/shared/domain/value-objects/money.vo.ts) | Impedisce di creare un `Email` o un `Money` invalido con `new`. L'unico ingresso è `Email.create(...)` o `Money.create(...)`: se hai l'oggetto in mano, **sai per certo che è valido**. |
| **`readonly` e `ReadonlyArray<T>`** | [`src/order/domain/entities/order.entity.ts`](../src/order/domain/entities/order.entity.ts) (righe 27-35, 113) | `get items(): ReadonlyArray<OrderItem>` impedisce al codice esterno di fare `order.items.push(...)` scavalcando le regole dell'aggregato. |
| **Generics con vincolo (`extends`)** | [`src/shared/domain/entity.ts`](../src/shared/domain/entity.ts)<br>[`src/order/domain/entities/order-item.entity.ts`](../src/order/domain/entities/order-item.entity.ts) | `Entity<T extends UniqueId = UniqueId>` permette a ogni entità di avere il proprio ID tipizzato (`OrderId`, `CustomerId`) mantenendo un default sensato. |
| **Union Types & `Record<K, V>`** | [`src/order/domain/value-objects/order-status.vo.ts`](../src/order/domain/value-objects/order-status.vo.ts) (righe 3-20)<br>[`src/shared/infrastructure/filters/application-exception.filter.ts`](../src/shared/infrastructure/filters/application-exception.filter.ts) (righe 13-17) | `Record<OrderStatusValue, OrderStatusValue[]>` e `Record<ApplicationExceptionCode, HttpStatus>` garantiscono a compile-time che **ogni** stato o codice d'errore sia gestito: se ne aggiungi uno nuovo e dimentichi di mapparlo, TypeScript fallisce la compilazione! |
| **`Symbol` come token runtime** | [`src/order/application/ports/order.repository.port.ts`](../src/order/application/ports/order.repository.port.ts) | Le `interface` TypeScript **spariscono a runtime** (type erasure). Per questo NestJS non può iniettare `OrderRepositoryPort`: si usa `export const ORDER_REPOSITORY = Symbol('ORDER_REPOSITORY')` come token univoco a runtime e l'interfaccia come tipo a compile-time. |
| **Type Inference da ORM (`$inferSelect`)** | [`src/order/infrastructure/adapters/drizzle-order.repository.ts`](../src/order/infrastructure/adapters/drizzle-order.repository.ts) (righe 121, 161) | `typeof orders.$inferSelect` deriva automaticamente il tipo TypeScript della riga SQL dallo schema Drizzle, evitando di duplicare interfacce DB a mano. |

---

## Pilastro 2 — NestJS Sotto il Cofano

NestJS non è solo "Express con i decoratori": è un framework enterprise costruito attorno a **Dependency Injection (DI)**, **Moduli incapsulati** e **Pipeline di richiesta**.

### Il ciclo di vita di una richiesta HTTP in questo repo

```text
HTTP Request
  │
  ▼
1. ValidationPipe (globale in src/main.ts, whitelist: true)
   → trasforma e valida il @Body() contro i decoratori di class-validator (es. RegisterCustomerDto)
   → rimuove silenziosamente proprietà extra non dichiarate nel DTO (protezione mass-assignment)
  │
  ▼
2. Route Pipes (es. @Param('id', ParseUUIDPipe))
   → rifiuta subito ID non UUID con HTTP 400 prima ancora di toccare l'Application Layer
  │
  ▼
3. Controller (es. OrderController)
   → costruisce un Command o una Query e lo passa a CommandBus / QueryBus
  │
  ▼
4. Handler + Domain + Repository (esecuzione caso d'uso)
  │
  ├──▶ Successo: Response DTO (OrderResponseDto.fromDomain) → JSON HTTP 200/201
  │
  └──▶ Eccezione:
       ├── DomainException      → DomainExceptionFilter      → HTTP 400
       └── ApplicationException → ApplicationExceptionFilter → HTTP 400 / 404 / 409
```

### Meccanismi NestJS da padroneggiare nel codice

1. **Incapsulamento dei Moduli (`imports`, `providers`, `exports`)**:
   * Apri [`src/customers/customer.module.ts`](../src/customers/customer.module.ts): nota che `exports: [CUSTOMER_REPOSITORY, NOTIFICATION_SERVICE]` espone **solo** quei due token. Tutto il resto (controller, handler interni) resta privato.
   * Apri [`src/shared/infrastructure/database/postgres/drizzle.module.ts`](../src/shared/infrastructure/database/postgres/drizzle.module.ts): il decoratore `@Global()` rende `DRIZZLE` iniettabile ovunque senza dover importare `DrizzleModule` in ogni modulo.
2. **Custom Providers (`useClass` vs `useFactory`)**:
   * `useClass` (es. `OrderModule`): binding statico 1-a-1 tra token e classe.
   * `useFactory` + `inject` (es. `ProductModule` su `PRODUCT_REPOSITORY`, `CustomerModule` su `NOTIFICATION_SERVICE`): permette di scegliere **a runtime** quale implementazione istanziare leggendo `ConfigService`.
3. **CQRS & RxJS (`@nestjs/cqrs`)**:
   * `CqrsModule.forRoot()` in `AppModule` registra un singolo `CommandBus`, `QueryBus` e `EventBus` condivisi.
   * `@CommandHandler`, `@QueryHandler`, `@EventsHandler`, `@Saga()` vengono scoperti automaticamente da NestJS se le classi sono elencate nei `providers` del modulo (osserva i file `index.ts` che esportano array `CommandHandlers`, `QueryHandlers`, `EventHandlers` poi espansi con `...CommandHandlers`).
   * `rawBody: true` in [`src/main.ts`](../src/main.ts) conserva il buffer HTTP grezzo su `req.rawBody`, letto dal decoratore `@RawBody()` in `PaymentController` per verificare la firma HMAC di Stripe.

---

## Pilastro 3 — Domain-Driven Design (DDD)

Il DDD risponde a una domanda precisa: **dove deve vivere la logica di business affinché il software resti comprensibile quando cresce?**

### 1. DDD Strategico (i confini grandi)
* **Bounded Context**: nel mondo reale "Ordine" significa cose diverse per chi spedisce e per chi gestisce i pagamenti. Qui `Order` gestisce articoli, indirizzi e stato di spedizione; `Payment` vede dell'ordine **solo** ciò che gli serve per incassare (`OrderPricing`: totale e righe) tramite un **Anti-Corruption Layer** (`OrderPricingAdapter`).
* **Ubiquitous Language**: i metodi non si chiamano `create()` / `updateStatus('confirmed')` — si chiamano `Order.place()`, `order.confirm()`, `order.ship(trackingNumber)`, `order.cancel(reason)`, `Payment.initiate()`, `Customer.register()`. Il codice parla la lingua del business.
* **Shared Kernel** ([`src/shared/domain/`](../src/shared/domain)): pochissimi concetti universali condivisi da tutti i contesti (`Money`, `UniqueId`, `Entity`, `AggregateRoot`).

### 2. DDD Tattico (i mattoni dentro un contesto)

| Pattern DDD | Caratteristica chiave | Esempio nel repo |
| :--- | :--- | :--- |
| **Value Object** | Definito dai suoi **valori** (non ha ID), **immutabile**, auto-validante, contiene comportamento. | `Money`, `Email`, `Sku`, `ShippingAddress`, `OrderStatus`, `PaymentStatus` |
| **Entity** | Definita dalla sua **identità** (`id`), mantiene uguaglianza per ID (`entity.equals(other)`). | `OrderItem` ([`src/order/domain/entities/order-item.entity.ts`](../src/order/domain/entities/order-item.entity.ts)) |
| **Aggregate Root** | Entità "guardiana" che protegge gli invarianti di tutto il grappolo. Si accede alle entità figlie **solo** attraverso la radice; si salva/carica sempre l'intero aggregato come unità atomica. | `Order` (possiede `OrderItem[]`), `Payment`, `Customer`, `Product` |
| **Domain Event** | Un **fatto già accaduto** (sempre al passato!). Disaccoppia l'azione principale dagli effetti collaterali. | `OrderPlacedEvent`, `PaymentCompletedEvent`, `OrderConfirmedEvent`, `CustomerRegisteredEvent` |
| **Repository** | Astrazione simile a una collezione in memoria per salvare/recuperare **solo Aggregate Root** (mai `OrderItemRepository`!). | `OrderRepositoryPort`, `CustomerRepositoryPort` |

> **Domanda di verifica per capire se hai assimilato il DDD:**
> *Perché `RegisterCustomerDto` ha `@IsEmail()` E allo stesso tempo `Email.create(...)` valida di nuovo il formato con una regex?*
> **Risposta**: perché la validazione nel DTO protegge il confine HTTP (fail-fast con messaggio API chiaro), mentre `Email.create(...)` protegge **l'invariante del Dominio** indipendentemente da come arriva il dato (HTTP, CLI, test unitario, coda messaggi, import batch). Un oggetto di dominio non si fida mai del chiamante.

---

## Pilastro 4 — Clean Architecture (Hexagonal / Ports & Adapters)

La regola d'oro della Clean Architecture è una sola — la **Dependency Rule**:

> **Il codice sorgente può dipendere solo verso l'interno. I layer interni (Domain, Application) non possono mai importare nulla dai layer esterni (Infrastructure, Presentation).**

### Come si applica in Clean Shop

```text
┌──────────────────────────────────────────────────────────┐
│  Presentation (Controller, DTO)   Infrastructure (DB,    │
│                                   Stripe, SMTP, ACL)     │
│        │                                   │             │
│        ▼                                   ▼             │
│  ┌────────────────────────────────────────────────────┐  │
│  │  Application (Use Cases, Queries, Events, PORTS)   │  │
│  │                       │                            │  │
│  │                       ▼                            │  │
│  │          ┌─────────────────────────┐               │  │
│  │          │  Domain (Entities, VOs, │               │  │
│  │          │  Events, Exceptions)    │               │  │
│  │          └─────────────────────────┘               │  │
│  └────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────┘
```

* **Come fa `PlaceOrderHandler` (Application) a salvare su Postgres senza importare `DrizzleOrderRepository` (Infrastructure)?**
  Con la **Dependency Inversion**:
  1. `Application` definisce l'interfaccia `OrderRepositoryPort` ([`src/order/application/ports/order.repository.port.ts`](../src/order/application/ports/order.repository.port.ts)).
  2. `Infrastructure` importa quell'interfaccia e la implementa (`class DrizzleOrderRepository implements OrderRepositoryPort`).
  3. `OrderModule` (il *Composition Root* del modulo) collega i due pezzi con `{ provide: ORDER_REPOSITORY, useClass: DrizzleOrderRepository }`.
* **Il test del nove**: guarda `ProductModule`! Poiché `CreateProductHandler` dipende solo da `ProductRepository`, cambiare database da PostgreSQL a MongoDB ha richiesto **zero modifiche** nei casi d'uso e nel dominio.

---

## Esercizi Pratici Consigliati (Dal Facile all'Avanzato)

Quando vorrai mettere le mani sul codice per consolidare ciò che hai studiato, ecco una scaletta di esercizi reali basati proprio su questo repository:

### Livello 1 — TypeScript & Unit Test di Dominio (senza DB!)
1. **Scrivi unit test Jest puri** (senza `Test.createTestingModule`!) per:
   * `Money` (`add`, `subtract`, mismatch valute, conversione centesimi).
   * `OrderStatus` (verifica che `pending → shipped` lanci `DomainException`, mentre `pending → confirmed → shipped → delivered` funzioni).
   * `Order.place()` e `OrderItem.applyDiscount()`.
   * *Perché*: toccherai con mano il più grande vantaggio della Clean Architecture — testare la logica di business in millisecondi senza avviare database o server HTTP.
2. **Correggi i 3 micro-bug nel codice del corso** (scrivendo prima un test che fallisce!):
   * `Money.isGreaterThan()` (`>=` invece di `>`).
   * `Money.assertSameCurrency()` (messaggio d'errore che ripete `this.currency`).
   * `CreatePaymentHandler` (manca `ApplicationExceptionCode.NOT_FOUND` quando l'ordine non esiste).

### Livello 2 — Clean Architecture Refactoring
3. **Ripulisci i confini dei moduli**:
   * Sposta `CustomerRegisteredEvent` da [`src/product/domain/events/`](../src/product/domain/events) a `src/customers/domain/events/`.
   * Sposta `PaymentGatewayPort` da [`src/payment/ports/`](../src/payment/ports) a [`src/payment/application/ports/`](../src/payment/application/ports).
   * Fai estendere `Payment` dal wrapper [`src/shared/domain/aggregate-root.ts`](../src/shared/domain/aggregate-root.ts) invece che direttamente da `@nestjs/cqrs`.
4. **Rimuovi il leak Stripe da `PaymentController`**:
   * Modifica `PaymentGatewayPort.constructWebhookEvent(...)` affinché restituisca un tipo neutro del layer Application (es. `{ type: 'payment_succeeded'; paymentId: string; transactionId: string } | { type: 'ignored' }`), spostando la lettura di `checkout.session.completed` e `session.payment_intent` dentro `StripePaymentAdapter`.

### Livello 3 — Estendere il Dominio End-to-End (Nuova Feature Completa)
5. **Aggiungi la gestione dello stock (Inventario)** lungo tutti i 4 layer:
   * Nel `Domain` di `Product`: aggiungi `decreaseStock(quantity: number)` (lancia `DomainException` se `stock < quantity`) e `isLowStock(): boolean` usando `lowStockThreshold` (che esiste già sull'entità!).
   * Emetti un nuovo Domain Event `ProductLowStockEvent` quando `isLowStock()` diventa vero.
   * Crea un `Command` (`ReserveProductStockCommand`) o reagisci a `OrderConfirmedEvent` con una **Saga** per scalare automaticamente lo stock al pagamento confermato.

---

> Torna all'indice principale: [`docs/README.md`](./README.md) · Mappa Concetti → File & Laboratorio Playground: [`docs/study/05-mappa-concetti-e-laboratorio.md`](./study/05-mappa-concetti-e-laboratorio.md)

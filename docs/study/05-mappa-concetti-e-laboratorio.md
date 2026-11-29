# 05 — Mappa Concetti → File del Repository & Laboratorio Guidato

**Navigazione:** [Indice](../README.md) · [C4-1 Context](../c4-1-context.md) · [C4-2 Container](../c4-2-container.md) · [C4-3 Components](../c4-3-components.md) · [C4-4 Code](../c4-4-code-and-domain.md) · [Flussi & ADR](../flows-and-adr.md) · [Guida Studio](../study-guide.md) · [01 TS](./01-typescript-essentials.md) · [02 NestJS](./02-nestjs-essentials.md) · [03 DDD](./03-ddd-essentials.md) · [04 Clean Arch](./04-clean-architecture-essentials.md) · **05 Mappa & Lab** · [06 Angular](./06-angular-ddd-essentials.md)

Questa guida raccoglie in un unico posto tutti i concetti architetturali discussi durante l'analisi del progetto, **collegando ogni singolo concetto al file esatto del repository** e tracciando passo-passo cosa succede nel codice quando usi il **Playground interattivo** sul branch `feat/json-mock-adapters`.

---

## 1. Tabella Maestra: Concetto → File Esatto nel Repository

Usa questa mappa come indice rapido mentre sfogli il codice da iPad.

### TypeScript & Fondamenta
| Concetto | File nel repository | Cosa osservare |
| :--- | :--- | :--- |
| `private constructor` + factory `static` | [`src/customers/domain/value-objects/email.vo.ts`](../../src/customers/domain/value-objects/email.vo.ts) | Impedisce di creare email invalide con `new`. |
| Parameter properties (`private readonly`) | [`src/shared/domain/value-objects/money.vo.ts`](../../src/shared/domain/value-objects/money.vo.ts) | Dichiara e assegna `amount` e `currency` nel costruttore. |
| Union Types + `Record<K, V>` esaustivo | [`src/order/domain/value-objects/order-status.vo.ts`](../../src/order/domain/value-objects/order-status.vo.ts) | `VALID_TRANSITIONS` obbliga a mappare tutti i 5 stati. |
| `ReadonlyArray<T>` | [`src/order/domain/entities/order.entity.ts`](../../src/order/domain/entities/order.entity.ts) | Espone `items` in sola lettura per proteggere l'aggregato. |
| Generics con vincolo (`extends`) | [`src/shared/domain/entity.ts`](../../src/shared/domain/entity.ts) | `Entity<T extends UniqueId = UniqueId>`. |
| `Symbol` token vs `interface` (type erasure) | [`src/order/application/ports/order.repository.port.ts`](../../src/order/application/ports/order.repository.port.ts) | `ORDER_REPOSITORY` (runtime) + `OrderRepositoryPort` (compile-time). |
| Inferenza tipi da schema SQL (`$inferSelect`) | [`src/order/infrastructure/adapters/drizzle-order.repository.ts`](../../src/order/infrastructure/adapters/drizzle-order.repository.ts) | Tipizzazione automatica delle righe Drizzle senza duplicazione. |

### NestJS & Infrastruttura Web
| Concetto | File nel repository | Cosa osservare |
| :--- | :--- | :--- |
| Bootstrap, `rawBody: true`, Pipe e Filter globali | [`src/main.ts`](../../src/main.ts) | `ValidationPipe({ whitelist: true })`, `ApplicationExceptionFilter`, `DomainExceptionFilter`. |
| Modulo radice + `CqrsModule.forRoot()` | [`src/app.module.ts`](../../src/app.module.ts) | Registrazione globale di CQRS, Config, DB e dei 4 Bounded Context. |
| Custom Providers (`useFactory` + `inject`) | [`src/product/product.module.ts`](../../src/product/product.module.ts)<br>[`src/customers/customer.module.ts`](../../src/customers/customer.module.ts) | Scelta a runtime tra Postgres / MongoDB / JSON e tra SMTP / Mock JSON. |
| Controller "magri" (`CommandBus` / `QueryBus`) | [`src/order/presentation/order.controller.ts`](../../src/order/presentation/order.controller.ts) | Nessuna logica di business: solo traduzione HTTP → Command/Query → Response DTO. |
| Validazione DTO (`class-validator`) | [`src/customers/presentation/dto/register-customer.dto.ts`](../../src/customers/presentation/dto/register-customer.dto.ts)<br>[`src/order/presentation/dtos/place-order.dto.ts`](../../src/order/presentation/dtos/place-order.dto.ts) | Validazione sintattica al confine HTTP. |
| Webhook con `@RawBody()` e `@Headers()` | [`src/payment/presentation/payment.controller.ts`](../../src/payment/presentation/payment.controller.ts) | Lettura payload grezzo e firma `stripe-signature`. |
| Traduzione eccezioni → HTTP Status | [`src/shared/infrastructure/filters/domain-exception.filter.ts`](../../src/shared/infrastructure/filters/domain-exception.filter.ts)<br>[`src/shared/infrastructure/filters/application-exception.filter.ts`](../../src/shared/infrastructure/filters/application-exception.filter.ts) | `DomainException` → `400`; `ApplicationException` → `400`/`404`/`409`. |

### Domain-Driven Design (DDD)
| Concetto | File nel repository | Cosa osservare |
| :--- | :--- | :--- |
| Aggregate Root (`place` vs `reconstitute`) | [`src/order/domain/entities/order.entity.ts`](../../src/order/domain/entities/order.entity.ts)<br>[`src/payment/domain/entities/payment.entity.ts`](../../src/payment/domain/entities/payment.entity.ts)<br>[`src/customers/domain/entities/customer.entity.ts`](../../src/customers/domain/entities/customer.entity.ts) | Creazione di business (valida invarianti + `apply()`) vs ricostruzione da DB (senza eventi). |
| Entity figlia dentro un Aggregato | [`src/order/domain/entities/order-item.entity.ts`](../../src/order/domain/entities/order-item.entity.ts) | Posseduta e salvata solo tramite `Order`. |
| Value Object con logica & aritmetica | [`src/shared/domain/value-objects/money.vo.ts`](../../src/shared/domain/value-objects/money.vo.ts) | Arrotondamento centesimi (`toCents()`), controllo valuta, operazioni immutabili. |
| Value Object come Macchina a Stati (FSM) | [`src/order/domain/value-objects/order-status.vo.ts`](../../src/order/domain/value-objects/order-status.vo.ts)<br>[`src/payment/domain/value-objects/payment-status.vo.ts`](../../src/payment/domain/value-objects/payment-status.vo.ts) | Transizioni valide incapsulate nel dominio, zero `if` sparsi nei service. |
| Domain Events (`apply()` + `commit()`) | `src/order/domain/events/*.event.ts`<br>[`src/payment/domain/events/payment-completed.event.ts`](../../src/payment/domain/events/payment-completed.event.ts) | Fatti già avvenuti al participio passato, pubblicati solo dopo `repository.save()`. |
| Anti-Corruption Layer (ACL) Cross-Context | [`src/order/infrastructure/adapters/customer.adapter.ts`](../../src/order/infrastructure/adapters/customer.adapter.ts)<br>[`src/order/infrastructure/adapters/product.adapter.ts`](../../src/order/infrastructure/adapters/product.adapter.ts)<br>[`src/payment/infrastructure/adapters/order-pricing.adapter.ts`](../../src/payment/infrastructure/adapters/order-pricing.adapter.ts) | Traduce i dati di un altro Bounded Context nella Port locale. |
| Shared Kernel | [`src/shared/domain/`](../../src/shared/domain) | `Entity`, `AggregateRoot`, `UniqueId`, `Money`, eccezioni condivise. |

### Clean Architecture, CQRS & Event-Driven Saga
| Concetto | File nel repository | Cosa osservare |
| :--- | :--- | :--- |
| Command + CommandHandler (Write Path) | [`src/order/application/use-cases/place-order/place-order.handler.ts`](../../src/order/application/use-cases/place-order/place-order.handler.ts)<br>[`src/payment/application/use-cases/confirm-payment/confirm-payment.handler.ts`](../../src/payment/application/use-cases/confirm-payment/confirm-payment.handler.ts) | Un handler per caso d'uso, `EventPublisher.mergeObjectContext()`, idempotenza sui webhook. |
| Query + QueryHandler (Read Path) | [`src/order/application/queries/handlers/get-order.handler.ts`](../../src/order/application/queries/handlers/get-order.handler.ts) | Separazione delle letture dalle scritture. |
| Event Handler (Side Effects) | [`src/customers/application/events/customer-registered.handler.ts`](../../src/customers/application/events/customer-registered.handler.ts)<br>[`src/order/application/events/order-confirmed.handler.ts`](../../src/order/application/events/order-confirmed.handler.ts) | Reazione asincrona agli eventi per inviare notifiche. |
| Saga Cross-Module (`@Saga()` RxJS) | [`src/order/application/sagas/order-fulfillment.saga.ts`](../../src/order/application/sagas/order-fulfillment.saga.ts) | Trasforma `PaymentCompletedEvent` in `ConfirmOrderCommand` senza importare `PaymentModule`. |
| Persistence Ignorance (`toPersistence`/`toDomain`) | [`src/order/infrastructure/adapters/drizzle-order.repository.ts`](../../src/order/infrastructure/adapters/drizzle-order.repository.ts)<br>[`src/order/infrastructure/adapters/json-order.repository.ts`](../../src/order/infrastructure/adapters/json-order.repository.ts) | Confronta i due file: stessa Port `OrderRepositoryPort`, due motori diversi (SQL vs JSON). |
| Response DTO (`fromDomain`) | [`src/order/presentation/dtos/order-response.dto.ts`](../../src/order/presentation/dtos/order-response.dto.ts) | Disaccoppia il JSON esposto dall'entità interna `Order`. |

---

## 2. La Prova Pratica della Clean Architecture (Branch `feat/json-mock-adapters`)

Su questo branch abbiamo sostituito **PostgreSQL**, **MongoDB**, **Stripe** e **SMTP/Nodemailer** con file JSON locali e mock. Ecco la dimostrazione concreta della **Dependency Rule**:

* **File modificati in `domain/`**: **0**
* **File modificati in `application/`**: **0**
* **File aggiunti solo in `infrastructure/`**:
  * [`src/shared/infrastructure/database/json/json-file.store.ts`](../../src/shared/infrastructure/database/json/json-file.store.ts) — helper di lettura/scrittura JSON con coda sequenziale su `data/*.json`.
  * [`src/customers/infrastructure/adapters/json-customer.repository.ts`](../../src/customers/infrastructure/adapters/json-customer.repository.ts) — implementa `CustomerRepositoryPort` ([`data/customers.json`](../../data/customers.json)).
  * [`src/product/infrastructure/adapters/json-product.repository.ts`](../../src/product/infrastructure/adapters/json-product.repository.ts) — implementa `ProductRepository` ([`data/products.json`](../../data/products.json)).
  * [`src/order/infrastructure/adapters/json-order.repository.ts`](../../src/order/infrastructure/adapters/json-order.repository.ts) — implementa `OrderRepositoryPort` ([`data/orders.json`](../../data/orders.json), salvando `Order` + `items[]` come unico documento aggregato).
  * [`src/payment/infrastructure/adapters/json-payment.repository.ts`](../../src/payment/infrastructure/adapters/json-payment.repository.ts) — implementa `PaymentRepository` ([`data/payments.json`](../../data/payments.json)).
  * [`src/customers/infrastructure/adapters/json-notification.adapter.ts`](../../src/customers/infrastructure/adapters/json-notification.adapter.ts) — implementa `NotificationPort` ([`data/notifications.json`](../../data/notifications.json)).
  * [`src/payment/infrastructure/adapters/mock-payment-gateway.adapter.ts`](../../src/payment/infrastructure/adapters/mock-payment-gateway.adapter.ts) — implementa `PaymentGatewayPort` (mock Stripe Checkout + webhook senza firma).
* **File aggiornati nel Composition Root (NestJS Modules)**:
  * [`src/customers/customer.module.ts`](../../src/customers/customer.module.ts), [`src/product/product.module.ts`](../../src/product/product.module.ts), [`src/order/order.module.ts`](../../src/order/order.module.ts), [`src/payment/payment.module.ts`](../../src/payment/payment.module.ts).
* **UI Angular su `/` (servita da NestJS)**:
  * [`src/shared/presentation/playground.controller.ts`](../../src/shared/presentation/playground.controller.ts) e [`frontend/src/app/app.component.ts`](../../frontend/src/app/app.component.ts) (vedi anche [06 Angular](./06-angular-ddd-essentials.md)).

---

## 3. Laboratorio Guidato nel Playground (Cosa Succede Dietro le Quinte)

Apri il preview su `/` e segui questi 4 esperimenti per vedere ogni pattern in esecuzione:

### Esperimento 1 — Protezione degli Invarianti (`DomainExceptionFilter`)
1. Vai su **Orders & Saga**, crea un nuovo ordine (nasce in stato `pending`).
2. Clicca subito **Ship** (saltando `Confirm`).
3. **Risultato**: HTTP `400 Bad Request` con `"Invalid order status transition: cannot transition from pending to shipped"`.
4. **File coinvolti in sequenza**:
   [`order.controller.ts`](../../src/order/presentation/order.controller.ts) → [`ship-order.handler.ts`](../../src/order/application/use-cases/ship-order/ship-order.handler.ts) → [`order.entity.ts`](../../src/order/domain/entities/order.entity.ts) (`ship()`) → [`order-status.vo.ts`](../../src/order/domain/value-objects/order-status.vo.ts) (`transitionTo()`) → [`domain-exception.filter.ts`](../../src/shared/infrastructure/filters/domain-exception.filter.ts).

### Esperimento 2 — Flusso Completo Pagamento + Webhook + Saga
1. Vai su **Payments & Webhook**, seleziona il tuo ordine `pending` e clicca **Crea Payment Session**.
   * [`create-payment.handler.ts`](../../src/payment/application/use-cases/create-payment/create-payment.handler.ts) legge i prezzi tramite [`order-pricing.adapter.ts`](../../src/payment/infrastructure/adapters/order-pricing.adapter.ts) (ACL), chiama [`mock-payment-gateway.adapter.ts`](../../src/payment/infrastructure/adapters/mock-payment-gateway.adapter.ts) e salva il pagamento in stato `processing` in [`data/payments.json`](../../data/payments.json).
2. Sul pagamento appena creato, clicca **Simula Webhook Stripe**.
   * [`payment.controller.ts`](../../src/payment/presentation/payment.controller.ts) → [`confirm-payment.handler.ts`](../../src/payment/application/use-cases/confirm-payment/confirm-payment.handler.ts) → [`payment.entity.ts`](../../src/payment/domain/entities/payment.entity.ts) (`complete()`) emette `PaymentCompletedEvent`.
   * **[`order-fulfillment.saga.ts`](../../src/order/application/sagas/order-fulfillment.saga.ts)** intercetta `PaymentCompletedEvent` sullo stream RxJS e lancia automaticamente `ConfirmOrderCommand`.
   * [`confirm-order.handler.ts`](../../src/order/application/use-cases/confirm-order/confirm-order.handler.ts) chiama `order.confirm()` (`pending → confirmed`) ed emette `OrderConfirmedEvent`.
   * [`order-confirmed.handler.ts`](../../src/order/application/events/order-confirmed.handler.ts) invia la notifica `"Order Ready to Ship"` all'amministratore.
3. Torna su **Orders & Saga**: vedrai l'ordine passato automaticamente a **`confirmed`**.

### Esperimento 3 — Idempotenza del Webhook
1. Su **Payments & Webhook**, clicca di nuovo **Simula Webhook Stripe** sullo stesso pagamento già `succeeded`.
2. **Risultato**: nessun errore e nessuna doppia conferma! In [`confirm-payment.handler.ts`](../../src/payment/application/use-cases/confirm-payment/confirm-payment.handler.ts) (righe 37-39) il controllo `if (payment.status.isSucceeded()) return;` rende il webhook **idempotente**.

### Esperimento 4 — Eventi di Dominio in [`data/notifications.json`](../../data/notifications.json)
1. Completa l'ordine cliccando **Ship** e poi **Deliver** su **Orders & Saga**.
2. Apri il tab **Event Notifications** (oppure leggi [`data/notifications.json`](../../data/notifications.json)): vedrai in ordine cronologico tutte le notifiche prodotte dagli Event Handler (`Welcome`, `Order Confirmation`, `Order Ready to Ship`, `Order Shipped`, `Order Delivered`) senza che nessun Command Handler abbia mai importato `NotificationPort`.

---

## 4. Riepilogo delle Piccole Imperfezioni nel Codice Originale (Ottime per Esercitarsi)

* [`src/product/domain/events/customer-registered.event.ts`](../../src/product/domain/events/customer-registered.event.ts) — si trova in `product` invece che in `customers`.
* [`src/payment/ports/payment-gateway.port.ts`](../../src/payment/ports/payment-gateway.port.ts) — si trova in `payment/ports/` invece che in `payment/application/ports/`.
* [`src/payment/domain/entities/payment.entity.ts`](../../src/payment/domain/entities/payment.entity.ts) — importa `AggregateRoot` direttamente da `@nestjs/cqrs` anziché da [`src/shared/domain/aggregate-root.ts`](../../src/shared/domain/aggregate-root.ts).
* [`src/payment/presentation/payment.controller.ts`](../../src/payment/presentation/payment.controller.ts) — ispeziona dettagli specifici di Stripe (`checkout.session.completed`, `session.payment_intent`) nel layer Presentation.
* [`src/order/application/events/order-delivered.handler.ts`](../../src/order/application/events/order-delivered.handler.ts) — tipizza `handle(event: OrderShippedEvent)` invece di `OrderDeliveredEvent`.
* [`src/shared/domain/value-objects/money.vo.ts`](../../src/shared/domain/value-objects/money.vo.ts) — `isGreaterThan` usa `>=` invece di `>` e `assertSameCurrency` stampa due volte `${this.currency}`.
* [`src/payment/application/use-cases/create-payment/create-payment.handler.ts`](../../src/payment/application/use-cases/create-payment/create-payment.handler.ts) — manca `ApplicationExceptionCode.NOT_FOUND` quando l'ordine non esiste.

---

> Torna all'indice: [`docs/README.md`](../README.md) · Percorso ed esercizi: [`docs/study-guide.md`](../study-guide.md)

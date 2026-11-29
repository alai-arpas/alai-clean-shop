# 03 — Domain-Driven Design (DDD) Essenziale per Capire Clean Shop

**Navigazione:** [Indice](../README.md) · [C4-1 Context](../c4-1-context.md) · [C4-2 Container](../c4-2-container.md) · [C4-3 Components](../c4-3-components.md) · [C4-4 Code](../c4-4-code-and-domain.md) · [Flussi & ADR](../flows-and-adr.md) · [Guida Studio](../study-guide.md) · [01 TS](./01-typescript-essentials.md) · [02 NestJS](./02-nestjs-essentials.md) · **03 DDD** · [04 Clean Arch](./04-clean-architecture-essentials.md) · [05 Mappa & Lab](./05-mappa-concetti-e-laboratorio.md) · [06 Angular](./06-angular-ddd-essentials.md)

Il DDD è un approccio alla progettazione del software che mette **le regole del dominio di business al centro del codice**, invece di modellarlo partendo dalle tabelle del database. Qui trovi solo i concetti presenti in Clean Shop, legati uno per uno ai file del repository.

---

## Parte A — DDD Strategico (Organizzazione ad alto livello)

### 1. Bounded Context
Un **Bounded Context** è un confine chiaro entro cui un modello di dominio ha un significato preciso. In Clean Shop ogni cartella principale sotto `src/` è un Bounded Context:
* `customers/` (anagrafica e notifiche)
* `product/` (catalogo)
* `order/` (ordini e fulfillment)
* `payment/` (incassi e checkout)

**Perché non mettere tutto insieme?** Perché il concetto di "Ordine" nel modulo `order` ha indirizzo, tracking e 5 stati, mentre nel modulo `payment` serve solo sapere quanto costa e quali righe mandare a Stripe.

### 2. Ubiquitous Language (Linguaggio Condiviso)
Nomi di classi, metodi ed eventi rispecchiano le azioni reali del business, non operazioni CRUD:
* `Order.place(...)` invece di `new Order()`
* `order.confirm()`, `order.ship(trackingNumber)`, `order.deliver()`, `order.cancel(reason)` invece di `order.setStatus(...)`
* `Payment.initiate(...)`, `payment.startCheckout()`, `payment.complete(...)`
* `Customer.register(...)`

### 3. Shared Kernel ([`src/shared/domain/`](../../src/shared/domain))
Un piccolo nucleo di concetti condivisi tra tutti i Bounded Context per evitare duplicazioni banali: `Money`, `UniqueId`, `Entity`, `AggregateRoot`, `DomainException`, `ApplicationException`.

### 4. Anti-Corruption Layer (ACL)
Quando un Bounded Context ha bisogno di dati da un altro contesto, non importa direttamente le sue entità nel proprio dominio: crea una **Port** con il *proprio* linguaggio e un **Adapter** che traduce.
* **Esempio perfetto nel repo**: `Payment` definisce `OrderPricingPort` (`{ total, lines }`) in [`src/payment/application/ports/order-pricing.port.ts`](../../src/payment/application/ports/order-pricing.port.ts). L'adapter `OrderPricingAdapter` legge `Order` da `ORDER_REPOSITORY` e lo traduce in `OrderPricing`. Se domani `Order` cambia struttura interna, `CreatePaymentHandler` non deve cambiare una virgola.
* Stesso principio per `CustomerPort`/`CustomerAdapter` e `ProductPort`/`ProductAdapter` dentro [`src/order/`](../../src/order).

> Approfondimento: [Martin Fowler — Bounded Context](https://martinfowler.com/bliki/BoundedContext.html) · [Ubiquitous Language](https://martinfowler.com/bliki/UbiquitousLanguage.html)

---

## Parte B — DDD Tattico (I mattoni dentro `domain/`)

### 1. Value Object (`domain/value-objects/`)
Un oggetto che rappresenta un **valore descrittivo senza identità propria**:
* Due `Money(10, 'USD')` sono intercambiabili (`equals()` confronta i valori, non l'ID).
* È **immutabile**: `money.add(other)` restituisce un **nuovo** `Money`, non modifica `this`.
* Si **auto-valida** alla creazione (es. `Email.create(...)`, `Sku.create(...)`, `Money.create(...)`).
* **Anti-pattern che risolve**: *Primitive Obsession* (usare `string` o `number` nudi dappertutto, rischiando di sommare dollari ed euro o passare una stringa vuota come email).
* **Esempio avanzato nel repo**: `OrderStatus` ([`src/order/domain/value-objects/order-status.vo.ts`](../../src/order/domain/value-objects/order-status.vo.ts)) incapsula l'intera **macchina a stati finiti** (`VALID_TRANSITIONS`), rendendo impossibile una transizione illegale come `delivered → pending`.

> Approfondimento: [Martin Fowler — Value Object](https://martinfowler.com/bliki/ValueObject.html)

### 2. Entity vs Aggregate Root (`domain/entities/`)
* **Entity (`Entity<T>`)**: ha un'**identità univoca** (`id`) che resta uguale anche se cambiano gli attributi. Esempio nel repo: `OrderItem` ([`src/order/domain/entities/order-item.entity.ts`](../../src/order/domain/entities/order-item.entity.ts)).
* **Aggregate Root (`AggregateRoot`)**: è l'entità "capo" di un gruppo di oggetti che devono restare sempre coerenti tra loro (**confine di consistenza**).
  * `Order` è l'Aggregate Root; `OrderItem` è un'entità figlia interna.
  * Non esiste un `OrderItemRepository` né un `OrderItemController`: ogni modifica o salvataggio passa da `Order` e da `DrizzleOrderRepository.save(order)` dentro una transazione unica.

> Approfondimento: [Martin Fowler — DDD Aggregate](https://martinfowler.com/bliki/DDD_Aggregate.html)

### 3. Factory Semantiche vs `reconstitute()`
Osserva tutte le entità del repo:
* `Order.place(...)` / `Customer.register(...)` / `Payment.initiate(...)`: crea un **nuovo** oggetto nel business, valida gli invarianti iniziali, genera un UUID e registra un Domain Event (`this.apply(...)`).
* `Order.reconstitute(props)` / `Customer.reconstitute(props)`: usato **solo dai Repository** quando caricano una riga già salvata su PostgreSQL/MongoDB. Ricostruisce l'oggetto **senza** emettere di nuovo gli eventi di creazione!

### 4. Domain Events (`domain/events/`)
Un Domain Event rappresenta un **fatto rilevante già avvenuto** (sempre al participio passato: `OrderPlacedEvent`, `PaymentCompletedEvent`, `OrderShippedEvent`).
* **Come funziona nel repo**:
  1. L'entità chiama `this.apply(new OrderPlacedEvent(...))` — l'evento viene solo messo in coda in memoria sull'aggregato.
  2. Il Command Handler salva prima su DB (`repository.save(order)`).
  3. Solo dopo il salvataggio chiama `order.commit()` per spedirlo sull'`EventBus`.
* **Perché**: disaccoppia la transazione principale dagli effetti collaterali (invio email in `OrderPlacedHandler`, conferma ordine via `OrderFulfillmentSaga`).

> Approfondimento: [Martin Fowler — Domain Event](https://martinfowler.com/eaaDev/DomainEvent.html)

### 5. `DomainException` vs `ApplicationException`
Il repo distingue nettamente due categorie di errori:
* **`DomainException`**: violazione di una regola di business intrinseca (es. `An order must contain at least one item`, `Stock cannot be negative`, transizione di stato non permessa).
* **`ApplicationException`**: errore di orchestrazione del caso d'uso che coinvolge il mondo esterno o il DB (es. `NOT_FOUND` se un ordine non esiste su DB, `CONFLICT` se un'email o uno SKU è già registrato).

---

### Risorse Esterne Consigliate per Approfondire DDD
* [Eric Evans — Domain-Driven Design Reference (PDF ufficiale gratuito)](https://www.domainlanguage.com/ddd/reference/) — il riassunto canonico e sintetico di tutti i pattern DDD scritto dall'autore stesso.
* [Martin Fowler — Domain-Driven Design Tag](https://martinfowler.com/tags/domain%20driven%20design.html) — brevi articoli chiari su ogni singolo concetto.

---

> Prossima scheda: [`04-clean-architecture-essentials.md`](./04-clean-architecture-essentials.md) — Clean Architecture, Ports & Adapters e CQRS.

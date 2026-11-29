# 04 — Clean Architecture, Ports & Adapters e CQRS in Clean Shop

**Navigazione:** [Indice](../README.md) · [C4-1 Context](../c4-1-context.md) · [C4-2 Container](../c4-2-container.md) · [C4-3 Components](../c4-3-components.md) · [C4-4 Code](../c4-4-code-and-domain.md) · [Flussi & ADR](../flows-and-adr.md) · [Guida Studio](../study-guide.md) · [01 TS](./01-typescript-essentials.md) · [02 NestJS](./02-nestjs-essentials.md) · [03 DDD](./03-ddd-essentials.md) · **04 Clean Arch** · [05 Mappa & Lab](./05-mappa-concetti-e-laboratorio.md) · [06 Angular](./06-angular-ddd-essentials.md)

Mentre il **DDD** ti dice *come modellare il business*, la **Clean Architecture** (e la sua gemella **Hexagonal Architecture / Ports & Adapters**) ti dice *come organizzare le cartelle e le dipendenze* affinché il business resti indipendente da framework, database e librerie esterne.

---

## 1. I 4 Layer presenti in ogni modulo del repo

Apri qualsiasi modulo (es. [`src/order/`](../../src/order)) e troverai sempre le stesse 4 cartelle:

| Layer | Cartella | Responsabilità | Può importare da |
| :--- | :--- | :--- | :--- |
| **Domain** | `domain/` | Entità, Aggregate Root, Value Objects, Domain Events, invarianti di business | Solo `shared/domain` (nessun DB, nessun HTTP) |
| **Application** | `application/` | Use Cases (Command Handlers), Query Handlers, Event Handlers, Saga, **Ports** | `domain/` + proprie `ports/` |
| **Infrastructure** | `infrastructure/` | **Adapters** concreti: Drizzle/Postgres, MongoDB, Stripe, Nodemailer, ACL verso altri moduli | `application/ports/` + `domain/` + SDK esterni |
| **Presentation** | `presentation/` | Controller NestJS, DTO di input/output, validazione HTTP | `application/` (Command/Query) + `domain/` (per `ResponseDto.fromDomain`) |

### La Regola d'Oro (Dependency Rule)
Le frecce di `import` puntano **sempre verso l'interno** (`Presentation` e `Infrastructure` → `Application` → `Domain`).
Se provi a cercare la parola `drizzle` o `stripe` o `nodemailer` dentro qualsiasi cartella `domain/` o `application/`, **non la troverai mai**.

> Approfondimento: [Robert C. Martin — The Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html)

---

## 2. Hexagonal Architecture: Ports & Adapters

Come fa `CreateProductHandler` (Application) a salvare un prodotto su PostgreSQL o MongoDB senza importare Drizzle né Mongo?

1. **Port** ([`src/product/application/ports/product.repository.port.ts`](../../src/product/application/ports/product.repository.port.ts)): è la "presa di corrente" definita dal core applicativo (`interface ProductRepository` + token `PRODUCT_REPOSITORY`).
2. **Adapter** ([`drizzle-product.repository.ts`](../../src/product/infrastructure/adapters/drizzle-product.repository.ts) e [`mongo-product.repository.ts`](../../src/product/infrastructure/adapters/mongo-product.repository.ts)): sono le "spine" intercambiabili che implementano quella presa.
3. **Composition Root** ([`src/product/product.module.ts`](../../src/product/product.module.ts)): il modulo NestJS decide quale spina collegare alla presa tramite Dependency Injection.

### La prova concreta in questo repository
Guarda due casi di sostituzione reale già presenti nel codice:
* **Database**: `ProductModule` passa da `DrizzleProductRepository` (PostgreSQL) a `MongoProductRepository` (MongoDB) cambiando solo la variabile `DATABASE=mongodb`.
* **Notifiche**: `CustomerModule` passa da `NodemailerEmailAdapter` (SMTP) a `ConsoleNotificationAdapter` (log su console) senza modificare una riga degli Event Handler.

> Approfondimento: [Alistair Cockburn — Hexagonal Architecture](https://alistair.cockburn.us/hexagonal-architecture/)

---

## 3. Persistence Ignorance & Mapping (`toPersistence` / `toDomain`)

Nota che nelle entità (`Order`, `Product`, `Customer`) **non esistono decoratori ORM** (niente `@Entity()`, `@Column()`, `@OneToMany()`).
* Lo schema del database sta separato in [`src/shared/infrastructure/database/postgres/schema/`](../../src/shared/infrastructure/database/postgres/schema).
* Ogni Repository Adapter ha due metodi statici privati:
  * `toPersistence(aggregate)` → converte l'aggregato (con Value Objects come `Money` e `ShippingAddress`) in colonne piatte SQL (`price_amount` in centesimi, `shipping_street`, ecc.).
  * `toDomain(row)` → riconverte la riga SQL in un aggregato chiamando `Aggregate.reconstitute(...)`.

**Perché questo sforzo in più?** Perché puoi rifattorizzare le tabelle del DB (o cambiare DB da SQL a NoSQL) senza rompere il modello di business, e viceversa.

---

## 4. DTO di Input vs DTO di Risposta (`fromDomain`)

In `presentation/dtos/` trovi sempre due tipi di DTO:
* **Input DTO** (`PlaceOrderDto`, `CreateProductDto`): definisce cosa può inviare il client HTTP e lo valida con `class-validator`.
* **Response DTO** (`OrderResponseDto`, `ProductResponseDto`): espone un metodo statico `fromDomain(order)` che estrae solo i campi voluti dall'API e formatta date/importi.

**Perché non restituire direttamente l'entità `Order` dal controller?** Perché esporresti campi privati (`_id`, `_status`), accoppieresti il contratto JSON dell'API alla struttura interna del dominio e rischieresti di far trapelare dati sensibili.

---

## 5. CQRS (Command Query Responsibility Segregation)

CQRS significa separare le operazioni che **modificano lo stato** (**Commands**) dalle operazioni che **leggono soltanto** (**Queries**):
* **Commands** (`use-cases/`): un file per Command + un file per Handler (`PlaceOrderHandler`, `ShipOrderHandler`, `CancelOrderHandler`). Ogni classe fa **una sola cosa** (*Single Responsibility Principle*), evitando servizi monolitici da migliaia di righe come `OrderService`.
* **Queries** (`queries/`): handler leggeri (`GetOrderHandler`, `ListOrdersHandler`) che non emettono eventi e non mutano mai stato.
* **Pragmatismo di questo repo**: qui le Query riusano lo stesso DB e lo stesso repository dei Command (CQRS *in-process* con modello condiviso). È il punto di partenza consigliato: si separa il modello di lettura su tabelle/viste dedicate solo quando la scala lo richiede davvero.

> Approfondimento: [Martin Fowler — CQRS](https://martinfowler.com/bliki/CQRS.html)

---

## 6. Compromessi reali da ricordare (per non cadere nel dogmatismo)

Studiando questo progetto imparerai anche che in ingegneria del software **non esistono architetture "pure al 100%"** — esistono compromessi consapevoli:
* `AggregateRoot` dipende da `@nestjs/cqrs` (pragmatismo: evita di riscrivere un EventBus da zero).
* Gli eventi viaggiano **in memoria** nello stesso processo (semplice e veloce; in sistemi distribuiti si introduce un *Transactional Outbox* + broker come Kafka/RabbitMQ).
* Un'architettura come questa brilla su domini ricchi di regole di business (ordini, pagamenti, stati, workflow); per un semplice microservizio CRUD anagrafico sarebbe sovradimensionata.

---

### Risorse Esterne Consigliate
* [C4 Model — Guida ufficiale ai 4 livelli](https://c4model.com/)
* [Martin Fowler — Dependency Inversion & Architecture](https://martinfowler.com/architecture/)
* [Khalil Stemmler — DDD & Clean Architecture con TypeScript](https://khalilstemmler.com/articles/domain-driven-design-intro/)

---

> Torna all'indice principale: [`docs/README.md`](../README.md) · Percorso ed esercizi: [`docs/study-guide.md`](../study-guide.md)

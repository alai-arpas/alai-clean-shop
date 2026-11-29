# Clean Shop — Documentazione Architetturale (Modello C4)

**Navigazione:** **Indice** · [C4-1 Context](./c4-1-context.md) · [C4-2 Container](./c4-2-container.md) · [C4-3 Components](./c4-3-components.md) · [C4-4 Code](./c4-4-code-and-domain.md) · [Flussi & ADR](./flows-and-adr.md) · [Guida Studio](./study-guide.md) · [01 TS](./study/01-typescript-essentials.md) · [02 NestJS](./study/02-nestjs-essentials.md) · [03 DDD](./study/03-ddd-essentials.md) · [04 Clean Arch](./study/04-clean-architecture-essentials.md) · [05 Mappa & Lab](./study/05-mappa-concetti-e-laboratorio.md) · [06 Angular](./study/06-angular-ddd-essentials.md) · [07 Meta-Guida & AI](./study/07-come-e-nata-la-guida-e-workflow-ai.md) · [08 Percorso Pratico](./study/08-percorso-pratico-ddd-clean-arch.md) · [09 Percorso Full-Stack](./study/09-percorso-angular-nestjs-full-stack.md) · [10 Doc Ufficiali](./study/10-risorse-e-documentazione-ufficiale.md)

Benvenuto nella documentazione tecnica di **Clean Shop**, un'applicazione e-commerce full-stack composta da un backend **NestJS** e da una SPA **Angular 19** (`frontend/`), entrambi progettati con **Clean Architecture (Hexagonal / Ports & Adapters)**, **Domain-Driven Design (DDD)**, **CQRS** e orchestrazione **Event-Driven (Saga)**.

La documentazione segue il **[Modello C4](https://c4model.com/)** (Context → Container → Component → Code), arricchita da **Sequence Diagram**, **State Machine**, **ER Diagram** e un registro delle **Decisioni Architetturali (ADR)** con analisi critica dei trade-off reali presenti nel codebase.

---

## Mappa della Documentazione

| Livello / Sezione | File | Contenuto principale |
| :--- | :--- | :--- |
| **C4 — Livello 1** | [`c4-1-context.md`](./c4-1-context.md) | **System Context**: attori, sistema Clean Shop e dipendenze esterne (Stripe, SMTP). |
| **C4 — Livello 2** | [`c4-2-container.md`](./c4-2-container.md) | **Container & Data Model**: monolite modulare NestJS, PostgreSQL (Drizzle), MongoDB, ER Diagram e configurazione/fallback. |
| **C4 — Livello 3** | [`c4-3-components.md`](./c4-3-components.md) | **Components & Bounded Contexts**: i 4 moduli (`Customer`, `Product`, `Order`, `Payment`), `Shared Kernel`, Ports & Adapters, Anti-Corruption Layer (ACL) e Saga. |
| **C4 — Livello 4** | [`c4-4-code-and-domain.md`](./c4-4-code-and-domain.md) | **Code & DDD Building Blocks**: Class Diagram del dominio, Value Objects, macchine a stati (`OrderStatus`, `PaymentStatus`), pipeline eccezioni e persistence mapping. |
| **Flussi & ADR** | [`flows-and-adr.md`](./flows-and-adr.md) | **Sequence Diagram End-to-End & ADR**: tracciamento completo Write/Read/Webhook/Saga e osservazioni critiche da Senior Architect. |
| **Percorso di Studio** | [`study-guide.md`](./study-guide.md) | **Guida Didattica & Esercizi**: ordine consigliato di lettura dei moduli ed esercizi pratici graduati. |

### Schede Essenziali di Studio ([`docs/study/`](./study))

Guide sintetiche con **solo le basi necessarie** per capire il codice del repository + link alla documentazione ufficiale per approfondire:

| Argomento | File | Focus |
| :--- | :--- | :--- |
| **TypeScript** | [`study/01-typescript-essentials.md`](./study/01-typescript-essentials.md) | `readonly`, `private constructor`, Union/`Record`, Generics, `Symbol` vs `interface`, `typeof`, Decoratori. |
| **NestJS** | [`study/02-nestjs-essentials.md`](./study/02-nestjs-essentials.md) | Bootstrap (`main.ts`), `@Module`, DI (`useClass`/`useFactory`), Pipes/DTO, Exception Filters, `@nestjs/cqrs` + RxJS Saga. |
| **DDD** | [`study/03-ddd-essentials.md`](./study/03-ddd-essentials.md) | Bounded Context, Ubiquitous Language, ACL, Value Objects, Entity vs Aggregate Root, `reconstitute()`, Domain Events. |
| **Clean Architecture & CQRS** | [`study/04-clean-architecture-essentials.md`](./study/04-clean-architecture-essentials.md) | Dependency Rule, 4 Layer, Ports & Adapters, Persistence Ignorance, DTO mapping, CQRS e compromessi reali. |
| **Mappa Concetti & Laboratorio** | [`study/05-mappa-concetti-e-laboratorio.md`](./study/05-mappa-concetti-e-laboratorio.md) | Tabella completa **Concetto → File nel repo**, prova pratica del branch JSON/mock ed esperimenti guidati. |
| **Angular 19 + DDD Frontend** | [`study/06-angular-ddd-essentials.md`](./study/06-angular-ddd-essentials.md) | Confronto speculare NestJS ↔ Angular, Standalone Components, Signals, Facade + Use Cases, `InjectionToken` e `HttpInterceptorFn`. |
| **Come è Nata la Guida & AI** | [`study/07-come-e-nata-la-guida-e-workflow-ai.md`](./study/07-come-e-nata-la-guida-e-workflow-ai.md) | Architettura del Bounded Context `learning`, ciclo di sviluppo quasi autonomo e ruolo di Gemini, Google AI Studio e Antigravity in questo progetto. |
| **Percorso Pratico (Livelli 1 → 4)** | [`study/08-percorso-pratico-ddd-clean-arch.md`](./study/08-percorso-pratico-ddd-clean-arch.md) | 4 laboratori progressivi (HTTP Inspector, modifica 4-layer, Dependency Inversion, feature cross-context Event-Driven). |
| **Percorso Full-Stack TypeScript** | [`study/09-percorso-angular-nestjs-full-stack.md`](./study/09-percorso-angular-nestjs-full-stack.md) | Roadmap in 4 moduli NestJS ↔ Angular (TypeScript strict, CQRS vs Signals, testing, checklist code review). |
| **Risorse & Doc Tecnici Ufficiali** | [`study/10-risorse-e-documentazione-ufficiale.md`](./study/10-risorse-e-documentazione-ufficiale.md) | Link ufficiali a TypeScript, Angular 19, NestJS, Drizzle, DDD/C4, Playwright, OWASP, Gemini, Google AI Studio e Antigravity. |

---

## Panoramica dei Bounded Context

| Bounded Context | Cartella | Aggregate Root | Responsabilità principale | Persistenza |
| :--- | :--- | :--- | :--- | :--- |
| **Customers** | [`src/customers/`](../src/customers) | `Customer` | Anagrafica clienti, validazione email, invio notifiche di benvenuto e servizio notifiche esportato. | PostgreSQL (Drizzle) |
| **Product** | [`src/product/`](../src/product) | `Product` | Catalogo prodotti, SKU univoci, prezzi, giacenze e filtri di ricerca. | PostgreSQL (Drizzle) **o** MongoDB (switch a runtime via `DATABASE`) |
| **Order** | [`src/order/`](../src/order) | `Order` (+ child `OrderItem`) | Ciclo di vita dell'ordine (`pending → confirmed → shipped → delivered / cancelled`), calcolo totali, validazione cross-context e orchestrazione fulfillment via Saga. | PostgreSQL (Drizzle, transazioni multi-tabella) |
| **Payment** | [`src/payment/`](../src/payment) | `Payment` | Inizio sessioni di checkout Stripe, ricezione webhook firmati, gestione idempotente della conferma pagamento ed emissione `PaymentCompletedEvent`. | PostgreSQL (Drizzle) + Stripe API |
| **Shared** | [`src/shared/`](../src/shared) | — | Shared Kernel (`Entity`, `AggregateRoot`, `UniqueId`, `Money`, eccezioni) e infrastruttura comune (`DrizzleModule`, `MongoModule`, Exception Filters globali). | Infrastruttura condivisa |

---

## Catalogo Completo degli Endpoint REST

### Customers (`/customers`)
| Metodo | Endpoint | Tipo CQRS | Comando / Query | Descrizione |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/customers` | Command | `RegisterCustomerCommand` | Registra un nuovo cliente ed emette `CustomerRegisteredEvent`. |
| `GET` | `/customers` | Query | `ListCustomersQuery` | Restituisce tutti i clienti mappati in `CustomerResponseDto`. |
| `GET` | `/customers/:id` | Query | `GetCustomerQuery` | Restituisce un singolo cliente (UUID validato via `ParseUUIDPipe`). |
| `DELETE` | `/customers/:id` | Command | `DeleteCustomerCommand` | Elimina un cliente per ID. |

### Products (`/products`)
| Metodo | Endpoint | Tipo CQRS | Comando / Query | Descrizione |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/products` | Command | `CreateProductCommand` | Crea un prodotto verificando unicità di SKU e nome. |
| `GET` | `/products` | Query | `ListProductsQuery` | Lista prodotti con filtri opzionali `?isActive=&minPrice=&maxPrice=`. |
| `GET` | `/products/:id` | Query | `GetProductQuery` | Restituisce un prodotto per UUID. |
| `DELETE` | `/products/:id` | Command | `DeleteProductCommand` | Elimina un prodotto per UUID. |

### Orders (`/orders`)
| Metodo | Endpoint | Tipo CQRS | Comando / Query | Descrizione |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/orders` | Command | `PlaceOrderCommand` | Crea un ordine in stato `pending` verificando cliente e prodotti via ACL; emette `OrderPlacedEvent`. |
| `GET` | `/orders` | Query | `ListOrdersQuery` | Lista ordini (opzionalmente filtrati per `?customerId=`). |
| `GET` | `/orders/:id` | Query | `GetOrderQuery` | Restituisce il dettaglio ordine completo di righe e totali calcolati. |
| `PATCH` | `/orders/:id/confirm` | Command | `ConfirmOrderCommand` | Transita `pending → confirmed` ed emette `OrderConfirmedEvent`. |
| `PATCH` | `/orders/:id/ship` | Command | `ShipOrderCommand` | Transita `confirmed → shipped` con `trackingNumber`; emette `OrderShippedEvent`. |
| `PATCH` | `/orders/:id/deliver` | Command | `DeliverOrderCommand` | Transita `shipped → delivered`; emette `OrderDeliveredEvent`. |
| `PATCH` | `/orders/:id/cancel` | Command | `CancelOrderCommand` | Transita `pending/confirmed → cancelled` con `reason`; emette `OrderCancelledEvent`. |

### Payments (`/payments`)
| Metodo | Endpoint | Tipo CQRS | Comando / Query | Descrizione |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/payments` | Command | `CreatePaymentCommand` | Crea una Stripe Checkout Session per un ordine e restituisce `{ paymentId, checkoutUrl }`. |
| `POST` | `/payments/webhook` | Webhook → Command | `ConfirmPaymentCommand` | Verifica firma Stripe (`rawBody`), completa il pagamento ed emette `PaymentCompletedEvent` (che attiva la Saga di conferma ordine). |

---

## Nota sui Diagrammi Mermaid

Tutti i diagrammi nella cartella `docs/` sono scritti in **Mermaid** (`C4Context`, `C4Container`, `C4Component`, `sequenceDiagram`, `classDiagram`, `stateDiagram-v2`, `erDiagram`) e sono renderizzati nativamente da GitHub, GitLab, Obsidian, VS Code e dai principali viewer Markdown su iPad.

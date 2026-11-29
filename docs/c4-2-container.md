# C4 Livello 2 — Container Diagram & Data Model

**Navigazione:** [Indice](./README.md) · [C4-1 Context](./c4-1-context.md) · **C4-2 Container** · [C4-3 Components](./c4-3-components.md) · [C4-4 Code](./c4-4-code-and-domain.md) · [Flussi & ADR](./flows-and-adr.md) · [Guida Studio](./study-guide.md) · [01 TS](./study/01-typescript-essentials.md) · [02 NestJS](./study/02-nestjs-essentials.md) · [03 DDD](./study/03-ddd-essentials.md) · [04 Clean Arch](./study/04-clean-architecture-essentials.md) · [05 Mappa & Lab](./study/05-mappa-concetti-e-laboratorio.md) · [06 Angular](./study/06-angular-ddd-essentials.md)

Il **Container Diagram** apre la scatola nera di Clean Shop e mostra le unità eseguibili/deployabili (frontend SPA Angular, API NestJS e data store) definite dal codice e da [`docker-compose.yml`](../docker-compose.yml).

---

## Diagramma C4 — Container

```mermaid
C4Container
    title Container Diagram — Clean Shop (NestJS API + Angular 19 SPA)

    Person(client, "Cliente / Admin", "Browser (Desktop / iPad) o client HTTP (Postman/cURL)")

    System_Boundary(cleanShopBoundary, "Clean Shop System") {
        Container(spa, "Clean Shop Web (Angular SPA)", "Angular 19, TypeScript, Signals, Tailwind CSS", "Applicazione Single Page strutturata a 4 Bounded Context DDD (Catalogo, Ordini FSM, Clienti, Eventi + HTTP Inspector). Servita come bundle statico da NestJS su /shop e /manage/*.")
        Container(api, "Clean Shop API", "Node.js 22, NestJS 11, TypeScript, @nestjs/cqrs", "Monolite modulare con 4 Bounded Context (Customers, Product, Order, Payment). Espone REST API e serve la SPA Angular su 0.0.0.0:3000, orchestrando CommandBus, QueryBus, EventBus e Saga in-process.")
        ContainerDb(postgres, "PostgreSQL Database", "PostgreSQL + Drizzle ORM", "Database relazionale primario. Memorizza customers, products, orders, order_items e payments con integrità referenziale e transazioni ACID.")
        ContainerDb(mongo, "MongoDB Database", "MongoDB (Driver nativo)", "Database documentale opzionale per la collection products (DATABASE=mongodb).")
        ContainerDb(jsonStore, "JSON File Store (Mock Mode)", "File JSON locali (data/*.json)", "Persistenza locale zero-config attiva quando DATABASE=json o in assenza di DB esterni.")
    }

    System_Ext(stripe, "Stripe API", "Gestione Checkout Sessions e Webhook firmati (o MockPaymentGatewayAdapter).")
    System_Ext(smtp, "SMTP Server", "Invio email transazionali (o JsonNotificationAdapter).")

    Rel(client, spa, "Usa storefront, carrello, FSM ordini e HTTP Inspector", "HTTPS / Browser")
    Rel(spa, api, "Invoca endpoint REST (/products, /customers, /orders, /payments, /playground/*)", "HTTP/JSON :3000")
    Rel(api, postgres, "Legge/scrive aggregati (Drizzle ORM + postgres.js)", "TCP :5432")
    Rel(api, mongo, "Legge/scrive collection products se DATABASE=mongodb", "TCP :27017")
    Rel(api, jsonStore, "Legge/scrive file JSON in modalità locale/mock", "File I/O")
    Rel(api, stripe, "Crea sessioni checkout e verifica firme webhook", "HTTPS / Stripe SDK")
    Rel(stripe, api, "Notifica checkout.session.completed", "POST /payments/webhook")
    Rel(api, smtp, "Invia email (fallback su JsonNotificationAdapter / Console)", "SMTP / Nodemailer")
```

---

## Perché un Monolite Modulare con Doppio Database?

1. **Un solo processo runtime (`NestJS API`)**:
   * Tutti i 4 Bounded Context convivono nello stesso processo Node.js e comunicano tramite **Port/Adapter in-process** (per le letture sincrone) e **`EventBus` RxJS in-process** (per eventi e Saga).
   * Riduce drasticamente la complessità operativa rispetto ai microservizi, mantenendo però confini così netti da rendere possibile l'estrazione futura di un modulo (es. `Payment` o `Order`) in un servizio autonomo sostituendo solo gli adapter infrastrutturali.
2. **Polyglot Persistence dimostrativa (`PostgreSQL` + `MongoDB`)**:
   * `Customers`, `Orders` e `Payments` usano esclusivamente **PostgreSQL** via **Drizzle ORM** (ottimo per integrità referenziale e transazioni atomiche su `orders` + `order_items`).
   * `ProductModule` dimostra il valore della **Hexagonal Architecture**: tramite una `useFactory` sul token `PRODUCT_REPOSITORY`, basta impostare `DATABASE=mongodb` per passare da `DrizzleProductRepository` a `MongoProductRepository` **senza modificare alcuna riga in Domain o Application**.
   * *Nota architetturale*: lo schema PostgreSQL definisce comunque una foreign key `order_items.product_id -> products.id`; in un utilizzo reale con `DATABASE=mongodb` per i prodotti, quel vincolo FK su Postgres andrebbe rimosso per mantenere davvero indipendenti i due store.

---

## Modello Dati Relazionale (PostgreSQL — Drizzle Schema)

Lo schema sorgente si trova in [`src/shared/infrastructure/database/postgres/schema/`](../src/shared/infrastructure/database/postgres/schema). Tutti gli importi monetari sono salvati come **interi in centesimi** (`integer`) affiancati dal codice valuta ISO-4217 (`varchar(3)`), evitando completamente imprecisioni floating-point.

```mermaid
erDiagram
    customers ||--o{ orders : "places"
    orders ||--|{ order_items : "contains"
    products ||--o{ order_items : "referenced_by"
    orders ||--o{ payments : "paid_by"

    customers {
        uuid id PK
        varchar email UK "unique, max 255"
        varchar first_name "max 100"
        varchar last_name "max 100"
        varchar phone "nullable, max 20"
        boolean is_active "default true"
        timestamp created_at
        timestamp updated_at
    }

    products {
        uuid id PK
        varchar name "max 255"
        text description
        varchar sku UK "unique, max 100"
        integer price_amount "in cents"
        varchar price_currency "default USD"
        integer stock "default 0"
        boolean is_active "default true"
        integer low_stock_threshold "default 5"
        timestamp created_at
        timestamp updated_at
    }

    orders {
        uuid id PK
        uuid customer_id FK
        order_status status "pending|confirmed|shipped|delivered|cancelled"
        integer total_amount "in cents"
        varchar total_currency "default USD"
        varchar shipping_street
        varchar shipping_city
        varchar shipping_state
        varchar shipping_zip_code
        varchar shipping_country
        varchar tracking_number "nullable"
        text notes "nullable"
        timestamp created_at
        timestamp updated_at
    }

    order_items {
        uuid id PK
        uuid order_id FK
        uuid product_id FK
        varchar product_name "snapshot nome prodotto"
        integer unit_price_amount "in cents"
        varchar unit_price_currency "default USD"
        integer quantity
        integer discount_amount "nullable, in cents"
        varchar discount_currency "nullable"
        timestamp created_at
    }

    payments {
        uuid id PK
        uuid order_id FK
        varchar gateway_transaction_id "nullable (Stripe payment_intent)"
        payment_status status "pending|processing|succeeded"
        integer amount "in cents"
        varchar currency "default USD"
        timestamp created_at
        timestamp updated_at
    }
```

### Dettaglio del Documento MongoDB (`products` collection)

Quando `DATABASE=mongodb`, `MongoProductRepository` persiste documenti con struttura piatta:

```json
{
  "_id": "uuid-v4",
  "name": "Mechanical Keyboard",
  "description": "Tactile switches",
  "sku": "KB-001",
  "priceAmount": 12999,
  "priceCurrency": "USD",
  "stock": 42,
  "isActive": true,
  "lowStockThreshold": 5,
  "createdAt": "ISODate",
  "updatedAt": "ISODate"
}
```

---

## Configurazione Runtime e Modalità Fallback (Senza Variabili d'Ambiente)

Tutte le variabili sono documentate in [`.env.example`](../.env.example). Per consentire l'avvio del server anche in ambienti privi di database o credenziali esterne (come AI Studio o ambienti locali senza Docker), i provider infrastrutturali implementano un fallback automatico:

| Variabile | Componente | Comportamento con variabile presente | Comportamento di fallback (assente / non raggiungibile) |
| :--- | :--- | :--- | :--- |
| `PORT` | [`src/main.ts`](../src/main.ts) | Ascolta su `0.0.0.0:<PORT>` | Ascolta su `0.0.0.0:3000` |
| `POSTGRES_DATABASE_URL` | `DrizzleProvider` | Connessione reale PostgreSQL + healthcheck `SELECT 1` | Warning su log + mock proxy Drizzle sicuro |
| `MONGODB_URI`, `MONGODB_DB_NAME` | `MongoProvider` | Connessione reale MongoDB (`clean_shop`) | Warning su log + store `Map` in-memory |
| `DATABASE` | `ProductModule` | `mongodb` → `MongoProductRepository`; altro → `DrizzleProductRepository` | Default `DrizzleProductRepository` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | `CustomerModule` | Istanzia `NodemailerEmailAdapter` | Usa `ConsoleNotificationAdapter` (logga le notifiche su console) |
| `STRIPE_SECRET_KEY`, `STRIPE_SUCCESS_URL`, `STRIPE_WEBHOOK_SECRET` | `StripePaymentAdapter` | Chiama le API Stripe reali e verifica firma HMAC webhook | Warning su log + mock session URL e parsing JSON diretto del payload webhook |
| `ADMIN_USER_ID` | `OrderConfirmedHandler` | Invia notifica `Order Ready to Ship` all'ID utente configurato | Fallback a `'admin'` |

---

> Prossimo livello: [`c4-3-components.md`](./c4-3-components.md) — esplora i componenti interni di ogni Bounded Context, la Dependency Rule, le Port/Adapter e la Saga.

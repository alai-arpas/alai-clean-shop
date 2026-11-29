# C4 Livello 1 — System Context

**Navigazione:** [Indice](./README.md) · **C4-1 Context** · [C4-2 Container](./c4-2-container.md) · [C4-3 Components](./c4-3-components.md) · [C4-4 Code](./c4-4-code-and-domain.md) · [Flussi & ADR](./flows-and-adr.md) · [Guida Studio](./study-guide.md) · [01 TS](./study/01-typescript-essentials.md) · [02 NestJS](./study/02-nestjs-essentials.md) · [03 DDD](./study/03-ddd-essentials.md) · [04 Clean Arch](./study/04-clean-architecture-essentials.md) · [05 Mappa & Lab](./study/05-mappa-concetti-e-laboratorio.md) · [06 Angular](./study/06-angular-ddd-essentials.md)

Il **System Context Diagram** mostra **Clean Shop** come una singola scatola nera al centro del proprio ecosistema, evidenziando **chi** utilizza il sistema e con **quali sistemi esterni** interagisce.

---

## Diagramma C4 — System Context

```mermaid
C4Context
    title System Context Diagram — Clean Shop E-Commerce API

    Person(customer, "Cliente", "Utente finale o client frontend che si registra, consulta il catalogo, effettua ordini e paga.")
    Person(admin, "Amministratore / Logistica", "Gestisce il catalogo prodotti, riceve avvisi di ordini pagati e aggiorna spedizioni e consegne.")

    System(cleanShop, "Clean Shop API", "Backend e-commerce NestJS (Modular Monolith) basato su Clean Architecture, DDD, CQRS ed Event-Driven Saga.")

    System_Ext(stripe, "Stripe", "Payment Gateway esterno. Gestisce le pagine di Checkout e notifica l'avvenuto pagamento tramite Webhook firmati.")
    System_Ext(smtp, "Server SMTP", "Servizio di posta esterno (es. Mailtrap, SendGrid, Gmail SMTP) usato tramite Nodemailer per l'invio delle email.")

    Rel(customer, cleanShop, "Registra account, sfoglia prodotti, crea ordini, avvia pagamenti", "HTTPS / JSON REST")
    Rel(customer, stripe, "Completa il pagamento sulla Checkout Page ospitata", "HTTPS")
    Rel(admin, cleanShop, "Crea/elimina prodotti, spedisce, consegna o annulla ordini", "HTTPS / JSON REST")

    Rel(cleanShop, stripe, "Crea Checkout Session con righe d'ordine e metadata", "HTTPS / Stripe SDK")
    Rel(stripe, cleanShop, "Invia evento asincrono checkout.session.completed", "HTTPS Webhook + stripe-signature")
    Rel(cleanShop, smtp, "Invia email di benvenuto, conferma ordine, spedizione, consegna, cancellazione e avvisi logistica", "SMTP / Nodemailer")
    Rel(smtp, customer, "Recapita email transazionali sullo stato account e ordini", "Email")
    Rel(smtp, admin, "Recapita notifica 'Order Ready to Ship' con indirizzo di spedizione", "Email")
```

---

## Analisi degli Attori e dei Sistemi Esterni

### 1. Attori (Personas)

* **Cliente (o Client Frontend / Mobile)**:
  * Effettua la registrazione (`POST /customers`).
  * Consulta il catalogo prodotti con filtri di prezzo e stato (`GET /products`).
  * Invia un ordine specificando articoli e indirizzo di spedizione (`POST /orders`).
  * Avvia il pagamento (`POST /payments`), riceve un `checkoutUrl` e completa la transazione su Stripe.
  * Consulta lo stato dei propri ordini (`GET /orders?customerId=...`) e può richiedere l'annullamento finché l'ordine non è spedito (`PATCH /orders/:id/cancel`).
* **Amministratore / Operatore Logistica**:
  * Gestisce il catalogo (`POST /products`, `DELETE /products/:id`).
  * Riceve automaticamente una notifica email (`Order Ready to Ship`) quando un ordine viene pagato e confermato dalla Saga.
  * Avanzamento del fulfillment fisico: registra la spedizione con tracking number (`PATCH /orders/:id/ship`) e la consegna (`PATCH /orders/:id/deliver`), oppure conferma manualmente un ordine (`PATCH /orders/:id/confirm`).

### 2. Confini del Sistema (`Clean Shop API`)

Clean Shop **non include** un frontend né gestisce direttamente dati di carte di credito:
* La sicurezza PCI-DSS è delegata interamente a **Stripe Checkout**.
* Il backend espone un'API HTTP/JSON sulla porta `3000` e abilita `rawBody: true` a livello di bootstrap ([`src/main.ts`](../src/main.ts)) **esclusivamente** per consentire la verifica crittografica della firma HMAC (`stripe-signature`) sui webhook in ingresso.
* Non gestisce autenticazione/autorizzazione JWT o RBAC: nel corso didattico il focus è interamente sull'isolamento dei Bounded Context, sulla purezza del Dominio e sui pattern CQRS/Event-Driven.

### 3. Sistemi Esterni

| Sistema Esterno | Protocollo / SDK | Direzione | Ruolo architetturale | Adapter nel codice |
| :--- | :--- | :--- | :--- | :--- |
| **Stripe** | HTTPS (`stripe` SDK) + Webhook | Bidirezionale | Creazione sessioni di pagamento e conferma asincrona tramite evento `checkout.session.completed`. | `StripePaymentAdapter` ([`src/payment/infrastructure/adapters/stripe-payment.adapter.ts`](../src/payment/infrastructure/adapters/stripe-payment.adapter.ts)) |
| **Server SMTP** | SMTP (`nodemailer`) | In uscita | Invio email transazionali ai clienti e all'amministratore. Sostituibile con logging su console senza toccare la business logic. | `NodemailerEmailAdapter` / `ConsoleNotificationAdapter` ([`src/customers/infrastructure/adapters/`](../src/customers/infrastructure/adapters)) |

---

> Prossimo livello: [`c4-2-container.md`](./c4-2-container.md) — esplora i container applicativi, i database (PostgreSQL + MongoDB) e lo schema relazionale.

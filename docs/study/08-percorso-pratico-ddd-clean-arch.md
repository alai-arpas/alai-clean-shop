# 08 — Percorso Pratico DDD & Clean Architecture (Livelli 1 → 4)

**Navigazione:** [Indice](../README.md) · [06 Angular](./06-angular-ddd-essentials.md) · [07 Meta-Guida & AI](./07-come-e-nata-la-guida-e-workflow-ai.md) · **08 Percorso Pratico** · [09 Percorso Full-Stack](./09-percorso-angular-nestjs-full-stack.md) · [10 Doc Ufficiali](./10-risorse-e-documentazione-ufficiale.md)

Questo percorso trasforma la teoria in pratica guidata in **4 livelli progressivi** direttamente su Clean Shop. Ogni passo indica i file reali da aprire (cliccabili qui dentro) e un criterio chiaro per sapere di averlo padroneggiato.

---

## Livello 1 — Osservare l’Architettura Viva (~30 min)

**Obiettivo:** vedere come un clic nella UI attraversa Angular, HTTP, NestJS CQRS, FSM di dominio ed EventBus.

1. Apri **Clienti** (`/manage/customers`) e crea un nuovo cliente con l’**HTTP Inspector** aperto in basso.
   - Osserva `POST /customers` (Command CQRS, risposta vuota `201`) seguito da `GET /customers` (Query di lettura).
2. Vai su **Catalogo** (`/shop`), aggiungi 2 articoli al **Carrello** e invia un ordine.
   - Apri [`place-order.use-case.ts`](../../frontend/src/app/order/application/use-cases/place-order.use-case.ts) lato Angular e [`place-order.handler.ts`](../../src/order/application/use-cases/place-order/place-order.handler.ts) lato NestJS: confronta i due flussi.
3. Vai su **Ordini** (`/manage/orders`) e prova a cliccare una transizione **non valida** (oppure osserva come i bottoni disponibili cambiano in base a [`order-status.vo.ts`](../../frontend/src/app/order/domain/order-status.vo.ts)).
4. Vai su **Eventi** (`/manage/events`) e simula un webhook Stripe per l’ordine in stato `pending`:
   - Osserva il passaggio automatico `pending → confirmed` orchestrato da [`order-fulfillment.saga.ts`](../../src/order/application/sagas/order-fulfillment.saga.ts) e la notifica persistita da [`order-confirmed.handler.ts`](../../src/order/application/events/order-confirmed.handler.ts).

> **Checkpoint Livello 1:** sai spiegare a voce perché `PaymentModule` e `OrderModule` comunicano senza importarsi a vicenda.

---

## Livello 2 — Prima Modifica Verticale sui 4 Layer (~1–2 ore)

**Obiettivo:** aggiungere una nuova regola di business attraversando **Domain → Application → Infrastructure → Presentation** su entrambi i lati, partendo dal test puro.

**Esercizio consigliato:** aggiungere un Value Object `CouponCode` (es. formato `CLEAN10`, maiuscolo, 5–12 caratteri alfanumerici) oppure una nota opzionale `OrderNote` (max 200 caratteri, trimmed).

1. **Parti dal Domain puro (zero import framework)**
   - Prendi a modello [`sku.vo.ts`](../../frontend/src/app/product/domain/sku.vo.ts) e [`money.vo.ts`](../../src/shared/domain/value-objects/money.vo.ts).
   - Usa `private constructor` + `static create()` + `readonly`.
   - Scrivi prima un test unitario sul modello di [`product.domain.test.ts`](../../frontend/src/app/product/domain/product.domain.test.ts) e fallo girare con `node:test`.
2. **Propaga nell’Application Layer**
   - Lato NestJS: aggiungi il campo al Command (`PlaceOrderCommand`) e validalo in [`place-order.handler.ts`](../../src/order/application/use-cases/place-order/place-order.handler.ts).
   - Lato Angular: aggiorna [`place-order.use-case.ts`](../../frontend/src/app/order/application/use-cases/place-order.use-case.ts) e [`cart.facade.ts`](../../frontend/src/app/order/application/facades/cart.facade.ts).
3. **Aggiorna Infrastructure & Persistence Mapping**
   - Aggiorna il mapper di [`json-order.repository.ts`](../../src/order/infrastructure/adapters/json-order.repository.ts) e [`http-order.adapter.ts`](../../frontend/src/app/order/infrastructure/http-order.adapter.ts).
4. **Esponi nella Presentation**
   - Aggiorna il DTO [`place-order.dto.ts`](../../src/order/presentation/dtos/place-order.dto.ts) e il form nel drawer [`cart-drawer.component.ts`](../../frontend/src/app/order/presentation/cart-drawer.component.ts).

> **Checkpoint Livello 2:** se il Value Object rifiuta un input non valido, il test `node:test` fallisce correttamente e il backend risponde `400` senza toccare il database.

---

## Livello 3 — Toccare con Mano la Dependency Inversion (~45 min)

**Obiettivo:** sostituire un intero adapter infrastrutturale **senza modificare una singola riga** in `domain/` o `application/`.

### Variante A (Angular — `InjectionToken`)
1. Apri il contratto [`product.gateway.port.ts`](../../frontend/src/app/product/application/ports/product.gateway.port.ts) e l’adapter reale [`http-product.adapter.ts`](../../frontend/src/app/product/infrastructure/http-product.adapter.ts).
2. Crea un nuovo file `in-memory-product.adapter.ts` che implementa `ProductGatewayPort` con un array in memoria.
3. Cambia **una sola riga** nel Composition Root [`app.config.ts`](../../frontend/src/app/app.config.ts): punta `PRODUCT_GATEWAY_PORT` al tuo nuovo adapter.
4. Avvia l’app: [`catalog-page.component.ts`](../../frontend/src/app/product/presentation/catalog-page.component.ts) e `ProductFacade` continuano a funzionare identici.

### Variante B (NestJS — `Symbol` Token + `useFactory`)
1. Apri [`product.module.ts`](../../src/product/product.module.ts) e osserva come `PRODUCT_REPOSITORY` commuta tra JSON, Drizzle (PostgreSQL) e MongoDB.
2. Fai lo stesso esperimento creando un adapter di notifica su console/file alternativo in `src/customers/infrastructure/adapters/` collegato in [`customer.module.ts`](../../src/customers/customer.module.ts).

> **Checkpoint Livello 3:** hai dimostrato concretamente la **Dependency Rule** (le dipendenze puntano verso le astrazioni interne, mai verso l’infrastruttura).

---

## Livello 4 — Nuova Feature Event-Driven Cross-Context (~2 ore)

**Obiettivo:** far collaborare `Order` e `Product` in modo disaccoppiato tramite Domain Events.

**Scenario:** quando un ordine passa a `confirmed` (o viene annullato con `cancelled`), aggiornare automaticamente la giacenza (`stock`) dei prodotti coinvolti.

1. Studia come [`payment-completed.event.ts`](../../src/payment/domain/events/payment-completed.event.ts) viene intercettato da [`order-fulfillment.saga.ts`](../../src/order/application/sagas/order-fulfillment.saga.ts).
2. Aggiungi nel dominio `Product` un metodo esplicito `reserveStock(quantity)` / `releaseStock(quantity)` che protegga l’invariante `stock >= 0`.
3. Crea un Command nel `ProductModule` (es. `AdjustProductStockCommand`) e una Saga o Event Handler che reagisca a `OrderConfirmedEvent` / `OrderCancelledEvent`.
4. Verifica tutto dalla UI Angular: conferma un ordine e controlla che il badge di giacenza in **Catalogo** si aggiorni.

---

## Approfondimenti Correlati

- [09 — Percorso Full-Stack TypeScript (NestJS ↔ Angular)](./09-percorso-angular-nestjs-full-stack.md) — piano di studio in 4 moduli con checklist da Senior Architect.
- [10 — Risorse & Documentazione Tecnica Ufficiale](./10-risorse-e-documentazione-ufficiale.md) — link ufficiali a TypeScript, Angular, NestJS, DDD, C4 e Gemini.
- [05 — Mappa Concetti & Laboratorio](./05-mappa-concetti-e-laboratorio.md) — tabella completa concetto → file sorgente.

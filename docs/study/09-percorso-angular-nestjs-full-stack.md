# 09 — Percorso Full-Stack TypeScript (NestJS ↔ Angular)

**Navigazione:** [Indice](../README.md) · [06 Angular](./06-angular-ddd-essentials.md) · [07 Meta-Guida & AI](./07-come-e-nata-la-guida-e-workflow-ai.md) · [08 Percorso Pratico](./08-percorso-pratico-ddd-clean-arch.md) · **09 Percorso Full-Stack** · [10 Doc Ufficiali](./10-risorse-e-documentazione-ufficiale.md)

Questo percorso è pensato per chi vuole consolidare **TypeScript avanzato, NestJS e Angular 19 insieme**, studiando gli stessi pattern architetturali in parallelo tra server e browser in **4 moduli progressivi**.

---

## Modulo A — TypeScript per Architetture Pulite

**Focus:** usare il type system per rendere **impossibili** gli stati illegali a tempo di compilazione.

| Cosa studiare | File nel repo da aprire | Doc ufficiale |
| :--- | :--- | :--- |
| `readonly`, `private constructor` e factory `create()` | [`money.vo.ts`](../../src/shared/domain/value-objects/money.vo.ts) · [`email.vo.ts`](../../frontend/src/app/customer/domain/email.vo.ts) | [TypeScript Classes](https://www.typescriptlang.org/docs/handbook/2/classes.html) |
| Union Types + `Record<K, V>` per macchine a stati (FSM) | [`order-status.vo.ts`](../../src/order/domain/value-objects/order-status.vo.ts) · [`order-status.vo.ts` (Angular)](../../frontend/src/app/order/domain/order-status.vo.ts) | [TypeScript Narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html) |
| Type erasure: perché servono `Symbol` e `InjectionToken` | [`order.repository.port.ts`](../../src/order/application/ports/order.repository.port.ts) · [`order.gateway.port.ts`](../../frontend/src/app/order/application/ports/order.gateway.port.ts) | [Angular InjectionToken](https://angular.dev/api/core/InjectionToken) |
| Scheda di supporto | [`01 — TypeScript Essenziale`](./01-typescript-essentials.md) | [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html) |

**Domanda di verifica:** perché in TypeScript non puoi iniettare direttamente una `interface OrderRepositoryPort` nel costruttore senza un `Symbol` (NestJS) o un `InjectionToken` (Angular)?

---

## Modulo B — Stato, Flusso Dati & CQRS tra Server e Client

**Focus:** capire la separazione tra **letture (Query)** e **scritture (Command)** e il ruolo dei **Signals** in Angular 19.

| Lato | Pattern in Clean Shop | File da confrontare |
| :--- | :--- | :--- |
| **Backend NestJS** | Controller sottile → `CommandBus` / `QueryBus` → Handler → Aggregate → `commit()` eventi | [`order.controller.ts`](../../src/order/presentation/order.controller.ts) · [`confirm-order.handler.ts`](../../src/order/application/use-cases/confirm-order/confirm-order.handler.ts) |
| **Frontend Angular** | Standalone Component (`OnPush`) → Signal Facade → Use Case → Gateway Port → `HttpClient` | [`orders-page.component.ts`](../../frontend/src/app/order/presentation/orders-page.component.ts) · [`order.facade.ts`](../../frontend/src/app/order/application/facades/order.facade.ts) |
| **Observability** | `HttpInterceptorFn` cattura ogni chiamata e alimenta uno store reattivo a Signals | [`http-trace.interceptor.ts`](../../frontend/src/app/shared/infrastructure/http-trace.interceptor.ts) · [`http-trace.store.ts`](../../frontend/src/app/shared/application/http-trace.store.ts) |
| **Guida Interattiva** | Cache locale + `computed()` + `prefetchDoc()` senza bloccare la UI | [`learning.facade.ts`](../../frontend/src/app/learning/application/facades/learning.facade.ts) |

**Domanda di verifica:** perché in Clean Shop le Facade Angular ricaricano la lista tramite Query dopo ogni `POST` o `PATCH`?

---

## Modulo C — Piramide di Testing & Sicurezza Pratica

**Focus:** test rapidi sul dominio, test sui confini di sicurezza e verifica end-to-end.

1. **Test del Dominio Puro (`node:test`)**: zero mock di Angular o DB, esecuzione in millisecondi.
   - Guarda [`money.vo.test.ts`](../../frontend/src/app/shared/domain/money.vo.test.ts), [`order.domain.test.ts`](../../frontend/src/app/order/domain/order.domain.test.ts) e [`c4-diagram.model.test.ts`](../../frontend/src/app/learning/domain/c4-diagram.model.test.ts).
2. **Test dei Confini di Sicurezza**: verificare esplicitamente i casi negativi (input malevoli, path traversal, URL non sicuri).
   - Guarda [`repo-file.guard.test.ts`](../../src/shared/presentation/repo-file.guard.test.ts) e [`doc-link.resolver.test.ts`](../../frontend/src/app/learning/domain/doc-link.resolver.test.ts).
3. **Sanitizzazione HTML**: ogni contenuto Markdown o codice evidenziato passa da `DOMPurify` in [`markdown-renderer.service.ts`](../../frontend/src/app/learning/infrastructure/markdown-renderer.service.ts) prima di arrivare al DOM.

---

## Modulo D — Checklist di Code Review (Da Usare Ogni Volta che Scrivi una Feature)

Prima di fare `git commit` su una nuova feature in questo progetto (o nei tuoi progetti futuri), verifica queste 6 domande:

- [ ] **Domain Purity:** c’è qualche import da `@nestjs/*`, `@angular/*`, `drizzle-orm` o `HttpClient` dentro `domain/`? *(Deve essere 0.)*
- [ ] **Invarianti protetti:** è possibile creare un’entità o un Value Object in stato invalido (es. prezzo negativo, email malformata, stato ordine illegale)? *(Deve essere impossibile.)*
- [ ] **Dipendenze invertite:** gli Use Case dipendono solo da interfacce/Port (`Symbol` o `InjectionToken`) e mai da adapter concreti?
- [ ] **Controller / Componenti sottili:** la logica di business è nel Domain/Application invece che nel Controller o nel template HTML?
- [ ] **Test sui confini:** hai almeno un test unitario per le nuove regole di dominio o di validazione?
- [ ] **Sicurezza input/output:** percorsi file, parametri URL e HTML dinamico sono validati e sanitizzati?

---

## Prossimo Passo Consigliato

Consulta la scheda [`10 — Risorse & Documentazione Tecnica Ufficiale`](./10-risorse-e-documentazione-ufficiale.md) per approfondire direttamente sulle fonti ufficiali i temi che vuoi consolidare di più.

# 10 — Risorse & Documentazione Tecnica Ufficiale

**Navigazione:** [Indice](../README.md) · [06 Angular](./06-angular-ddd-essentials.md) · [07 Meta-Guida & AI](./07-come-e-nata-la-guida-e-workflow-ai.md) · [08 Percorso Pratico](./08-percorso-pratico-ddd-clean-arch.md) · [09 Percorso Full-Stack](./09-percorso-angular-nestjs-full-stack.md) · **10 Doc Ufficiali**

Raccolta ragionata della **documentazione tecnica ufficiale** per tutte le tecnologie usate in Clean Shop e nel suo workflow di sviluppo. Ogni link esterno si apre in una nuova scheda del browser, mentre i link ai file `.ts` si aprono direttamente nel pannello codice.

---

## 1. TypeScript

| Risorsa Ufficiale | Perché consultarla per Clean Shop | Dove la vedi applicata qui |
| :--- | :--- | :--- |
| [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html) | Fondamentali del type system, `strict` mode e tipizzazione strutturale. | Tutto `src/` e `frontend/src/` |
| [Classes (`private`, `readonly`)](https://www.typescriptlang.org/docs/handbook/2/classes.html) | Costruttori privati, proprietà immutabili e factory method statici per Entity e VO. | [`money.vo.ts`](../../src/shared/domain/value-objects/money.vo.ts) |
| [Narrowing & Union Types](https://www.typescriptlang.org/docs/handbook/2/narrowing.html) | Tipi unione discriminati e macchine a stati sicure a compile-time. | [`order-status.vo.ts`](../../src/order/domain/value-objects/order-status.vo.ts) · [`doc-link.resolver.ts`](../../frontend/src/app/learning/domain/doc-link.resolver.ts) |
| [Generics](https://www.typescriptlang.org/docs/handbook/2/generics.html) | Classi base riutilizzabili (`Entity<T>`, `InjectionToken<T>`, `Signal<T>`). | [`entity.ts`](../../src/shared/domain/entity.ts) |
| [Utility Types (`Record`, `Readonly`)](https://www.typescriptlang.org/docs/handbook/utility-types.html) | Mappe esaustive come `Record<OrderStatusValue, ...>` e DTO immutabili. | [`order-status.vo.ts`](../../frontend/src/app/order/domain/order-status.vo.ts) |

---

## 2. Angular 19

| Risorsa Ufficiale | Perché consultarla per Clean Shop | Dove la vedi applicata qui |
| :--- | :--- | :--- |
| [Angular Documentation (`angular.dev`)](https://angular.dev/overview) | Guida moderna ufficiale per Angular 19+ (Standalone-first). | [`app.config.ts`](../../frontend/src/app/app.config.ts) |
| [Angular Signals (`signal`, `computed`)](https://angular.dev/guide/signals) | Gestione reattiva dello stato nelle Facade senza complessità boilerplate. | [`order.facade.ts`](../../frontend/src/app/order/application/facades/order.facade.ts) · [`learning.facade.ts`](../../frontend/src/app/learning/application/facades/learning.facade.ts) |
| [Dependency Injection & `InjectionToken`](https://angular.dev/guide/di/dependency-injection-providers) | Implementare Ports & Adapters nel frontend tramite `useExisting` / `useClass`. | [`order.gateway.port.ts`](../../frontend/src/app/order/application/ports/order.gateway.port.ts) · [`app.config.ts`](../../frontend/src/app/app.config.ts) |
| [Control Flow (`@if`, `@for`)](https://angular.dev/guide/templates/control-flow) | Sintassi template nativa ad alte prestazioni usata in tutti i componenti. | [`catalog-page.component.ts`](../../frontend/src/app/product/presentation/catalog-page.component.ts) |
| [`HttpClient` & Functional Interceptors](https://angular.dev/guide/http/interceptors) | Chiamate REST tipizzate e cattura globale del traffico per l’HTTP Inspector. | [`http-trace.interceptor.ts`](../../frontend/src/app/shared/infrastructure/http-trace.interceptor.ts) |
| [Angular Router (Lazy `loadComponent`)](https://angular.dev/guide/routing) | Caricamento pigro per rotta (`/shop`, `/manage/*`, `/learn`). | [`app.routes.ts`](../../frontend/src/app/app.routes.ts) |

---

## 3. NestJS, CQRS & Persistenza

| Risorsa Ufficiale | Perché consultarla per Clean Shop | Dove la vedi applicata qui |
| :--- | :--- | :--- |
| [NestJS Documentation](https://docs.nestjs.com/) | Moduli, Controller, DI container e ciclo di vita delle richieste HTTP. | [`app.module.ts`](../../src/app.module.ts) |
| [NestJS Custom Providers (`useFactory`)](https://docs.nestjs.com/fundamentals/custom-providers) | Associare token `Symbol` ad adapter diversi in base alle variabili ambiente. | [`order.module.ts`](../../src/order/order.module.ts) · [`product.module.ts`](../../src/product/product.module.ts) |
| [NestJS CQRS (`@nestjs/cqrs`)](https://docs.nestjs.com/recipes/cqrs) | `CommandBus`, `QueryBus`, `EventBus`, `AggregateRoot` e `@Saga()`. | [`order-fulfillment.saga.ts`](../../src/order/application/sagas/order-fulfillment.saga.ts) |
| [NestJS Exception Filters](https://docs.nestjs.com/exception-filters) | Tradurre eccezioni pure di dominio in status HTTP (`400`, `404`, `409`). | [`domain-exception.filter.ts`](../../src/shared/infrastructure/filters/domain-exception.filter.ts) |
| [RxJS Documentation](https://rxjs.dev/guide/overview) | Operatori reattivi (`pipe`, `map`, `ofType`) usati nelle Saga CQRS. | [`order-fulfillment.saga.ts`](../../src/order/application/sagas/order-fulfillment.saga.ts) |
| [Drizzle ORM Documentation](https://orm.drizzle.team/docs/overview) | Schema SQL tipizzato e transazioni PostgreSQL negli adapter di persistenza. | [`drizzle-order.repository.ts`](../../src/order/infrastructure/adapters/drizzle-order.repository.ts) |

---

## 4. Architettura, DDD, Modello C4 & Testing

| Risorsa Ufficiale | Perché consultarla per Clean Shop | Dove la vedi applicata qui |
| :--- | :--- | :--- |
| [The C4 Model (`c4model.com`)](https://c4model.com/) | I 4 livelli di astrazione architetturale (Context, Container, Component, Code). | [`c4-diagram.model.ts`](../../frontend/src/app/learning/domain/c4-diagram.model.ts) |
| [Martin Fowler — Domain-Driven Design](https://martinfowler.com/bliki/DomainDrivenDesign.html) | Bounded Context, Ubiquitous Language, Aggregate e Value Object. | [`03 — DDD Essenziale`](./03-ddd-essentials.md) |
| [Martin Fowler — CQRS](https://martinfowler.com/bliki/CQRS.html) | Separazione tra modello di scrittura (Command) e modello di lettura (Query). | [`04 — Clean Architecture`](./04-clean-architecture-essentials.md) |
| [The Clean Architecture (R. C. Martin)](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html) | La Dependency Rule e i cerchi concentrici dell’architettura. | [`04 — Clean Architecture`](./04-clean-architecture-essentials.md) |
| [Node.js Built-in Test Runner (`node:test`)](https://nodejs.org/api/test.html) | Eseguire test unitari del dominio puro senza dipendenze pesanti. | [`order.domain.test.ts`](../../frontend/src/app/order/domain/order.domain.test.ts) |
| [Tailwind CSS Documentation](https://tailwindcss.com/docs) | Styling utility-first usato nell’interfaccia Angular e nella guida. | [`styles.css`](../../frontend/src/styles.css) |
| [Playwright Documentation](https://playwright.dev/docs/intro) | Automazione browser e verifica end-to-end / responsive. | [`07 — Meta-Guida & AI`](./07-come-e-nata-la-guida-e-workflow-ai.md) |
| [OWASP Path Traversal & XSS Prevention](https://owasp.org/www-community/attacks/Path_Traversal) | Principi dietro il confinamento file lato server e la sanitizzazione HTML con DOMPurify. | [`repo-file.guard.ts`](../../src/shared/presentation/repo-file.guard.ts) · [`markdown-renderer.service.ts`](../../frontend/src/app/learning/infrastructure/markdown-renderer.service.ts) |

---

## 5. Gemini, Google AI Studio & Sviluppo Agentico

| Risorsa Ufficiale | Cosa copre | Riferimento in questo progetto |
| :--- | :--- | :--- |
| [Google AI for Developers (Gemini API Docs)](https://ai.google.dev/gemini-api/docs) | Documentazione ufficiale su modelli Gemini, capacità multimodali (testo + visione), function calling e SDK. | [`07 — Meta-Guida & AI`](./07-come-e-nata-la-guida-e-workflow-ai.md) |
| [Google AI Studio](https://aistudio.google.com/) | Ambiente web di sviluppo, prototyping e anteprima cloud dove viene costruito ed eseguito questo progetto. | [`07 — Meta-Guida & AI`](./07-come-e-nata-la-guida-e-workflow-ai.md) |
| [Gemini Models Overview](https://ai.google.dev/gemini-api/docs/models) | Panoramica dei modelli Gemini, finestre di contesto e casi d’uso per ragionamento e codice. | Uso a tempo di sviluppo per architettura e review visiva |
| [Gemini API — Structured Outputs & Tools](https://ai.google.dev/gemini-api/docs/function-calling) | Come un modello interagisce con strumenti esterni (lettura file, comandi, test) nei flussi agentici. | Ciclo agentico descritto in [`07 — Meta-Guida & AI`](./07-come-e-nata-la-guida-e-workflow-ai.md) |
| [Google Antigravity](https://antigravity.google/) | Sito ufficiale dell’ambiente di sviluppo agentico guidato da Gemini (pianificazione, esecuzione multi-file e verifica autonoma in browser). | Paradigma di sviluppo analizzato nella scheda `07` |

---

## Come Usare Questo Indice Mentre Studi

1. Parti sempre da un **file reale di Clean Shop** (es. `order-status.vo.ts` o `order.facade.ts`).
2. Quando incontri una sintassi o un pattern che non ti è chiaro al 100%, apri la relativa voce nella tabella sopra.
3. Torna al [Percorso Pratico (`08`)](./08-percorso-pratico-ddd-clean-arch.md) e applica subito quel concetto in un piccolo esperimento su un branch di prova.

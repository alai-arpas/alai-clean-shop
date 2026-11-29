# 07 — Come è Nata Questa Guida & Workflow di Sviluppo Agentico

**Navigazione:** [Indice](../README.md) · [C4-1 Context](../c4-1-context.md) · [C4-2 Container](../c4-2-container.md) · [C4-3 Components](../c4-3-components.md) · [C4-4 Code](../c4-4-code-and-domain.md) · [Flussi & ADR](../flows-and-adr.md) · [Guida Studio](../study-guide.md) · [01 TS](./01-typescript-essentials.md) · [02 NestJS](./02-nestjs-essentials.md) · [03 DDD](./03-ddd-essentials.md) · [04 Clean Arch](./04-clean-architecture-essentials.md) · [05 Mappa & Lab](./05-mappa-concetti-e-laboratorio.md) · [06 Angular](./06-angular-ddd-essentials.md) · **07 Meta-Guida & AI**

Questa scheda è una **meta-guida**: racconta come è stata progettata e costruita la sezione **Guida (`/learn`)** che stai leggendo in questo momento, quali processi quasi autonomi sono stati eseguiti per costruire e verificare l'intero progetto Clean Shop, e quale ruolo concreto hanno avuto **Gemini**, **Google AI Studio** e **Antigravity** limitatamente a questo repository.

---

## 1. Come è Stata Costruita Questa Guida (Il 5° Bounded Context: `learning`)

Invece di aggiungere una pagina scollegata o una documentazione statica separata, la Guida è stata progettata come un vero **5° Bounded Context DDD** dentro l'applicazione Angular (`frontend/src/app/learning/`), rispettando esattamente la stessa **Clean Architecture** di `product`, `customer`, `order` e `payment`.

### Architettura a 4 Layer della Guida

| Layer | File nel Repository (cliccabili) | Responsabilità |
| :--- | :--- | :--- |
| **Domain** *(Pure TS, 0 import `@angular`)* | [`c4-diagram.model.ts`](../../frontend/src/app/learning/domain/c4-diagram.model.ts) | Modella i 5 livelli C4 (`L1` → `L4`), nodi, confini, archi e la geometria pura `computeEdgeGeometry()`. |
| **Domain** *(Pure TS)* | [`study-catalog.model.ts`](../../frontend/src/app/learning/domain/study-catalog.model.ts) | Catalogo tipizzato delle schede di studio e dei documenti architetturali. |
| **Domain** *(Pure TS)* | [`doc-link.resolver.ts`](../../frontend/src/app/learning/domain/doc-link.resolver.ts) | Classifica ogni link cliccato in Markdown (`doc`, `source`, `external`, `anchor`, `blocked`) impedendo schemi pericolosi o path traversal. |
| **Domain Unit Tests** | [`c4-diagram.model.test.ts`](../../frontend/src/app/learning/domain/c4-diagram.model.test.ts) · [`doc-link.resolver.test.ts`](../../frontend/src/app/learning/domain/doc-link.resolver.test.ts) | Test eseguiti in millisecondi con `node:test` senza dover avviare Angular o un browser. |
| **Application (Ports)** | [`learning.gateway.port.ts`](../../frontend/src/app/learning/application/ports/learning.gateway.port.ts) | Definisce il contratto astratto `LearningGatewayPort` e l'`InjectionToken` (`LEARNING_GATEWAY_PORT`). |
| **Application (Use Cases)** | [`load-study-doc.use-case.ts`](../../frontend/src/app/learning/application/use-cases/load-study-doc.use-case.ts) · [`load-source-file.use-case.ts`](../../frontend/src/app/learning/application/use-cases/load-source-file.use-case.ts) | Casi d'uso dedicati per caricare una scheda Markdown o un file sorgente. |
| **Application (Facade)** | [`learning.facade.ts`](../../frontend/src/app/learning/application/facades/learning.facade.ts) | Gestisce stato reattivo con **Angular Signals** (`mode`, `activeDiagram`, `selectedNode`, `sourceViewer`), cache in memoria e `prefetchDoc()`. |
| **Infrastructure (HTTP)** | [`http-learning.adapter.ts`](../../frontend/src/app/learning/infrastructure/http-learning.adapter.ts) | Implementa la Port interrogando gli endpoint NestJS `/playground/docs/content` e `/playground/source`. |
| **Infrastructure (Rendering)** | [`markdown-renderer.service.ts`](../../frontend/src/app/learning/infrastructure/markdown-renderer.service.ts) | Converte Markdown in HTML con **`marked`**, evidenzia il codice con **`highlight.js`**, sostituisce i blocchi `mermaid` con pulsanti di salto ai diagrammi C4 interattivi e sanitizza tutto con **`DOMPurify`**. |
| **Presentation (UI)** | [`c4-canvas.component.ts`](../../frontend/src/app/learning/presentation/c4-canvas.component.ts) | Canvas SVG interattivo con `<foreignObject>`, zoom, trascinamento (mouse/touch), drill-down tra livelli e pannello Inspector. |
| **Presentation (UI)** | [`source-code-drawer.component.ts`](../../frontend/src/app/learning/presentation/source-code-drawer.component.ts) · [`learn-page.component.ts`](../../frontend/src/app/learning/presentation/learn-page.component.ts) | Pannello laterale codice sorgente con numeri di riga e pagina dual-mode (Diagrammi C4 / Schede di Studio) con delega degli eventi click sui link. |
| **Composition Root & Routing** | [`app.config.ts`](../../frontend/src/app/app.config.ts) · [`app.routes.ts`](../../frontend/src/app/app.routes.ts) | Lega `LEARNING_GATEWAY_PORT` a `HttpLearningAdapter` e registra la rotta lazy `/learn`. |
| **Backend Read-Only + Guard** | [`repo-file.guard.ts`](../../src/shared/presentation/repo-file.guard.ts) · [`repo-file.guard.test.ts`](../../src/shared/presentation/repo-file.guard.test.ts) · [`playground.controller.ts`](../../src/shared/presentation/playground.controller.ts) | Espone in sola lettura i file di `docs/`, `src/` e `frontend/src/` usando risoluzione canonica `realpathSync` e confinamento stretto per bloccare `..`, `.env` o `package.json`. |

### Tre Scelte Architetturali Chiave della Guida

1. **Single Source of Truth (nessuna duplicazione dei testi)**: le schede di studio **non** sono copiate dentro il codice Angular. Il backend legge direttamente i file `.md` reali della cartella `docs/`. Così se aggiorni una guida in `docs/study/`, si aggiornano contemporaneamente sia GitHub sia la vista in-app `/learn`.
2. **SVG + `<foreignObject>` al posto di Mermaid per i C4**: su GitHub i diagrammi C4 Mermaid diventano piccoli e poco leggibili su schermo o iPad. Qui il modello dei nodi e degli archi vive in TypeScript puro ([`c4-diagram.model.ts`](../../frontend/src/app/learning/domain/c4-diagram.model.ts)) e viene disegnato in un canvas SVG controllato da Angular Signals: ogni blocco è un vero `<button>` accessibile, zoomabile, trascinabile e collegato ai file reali del repository.
3. **Sicurezza by design nella lettura e nel rendering**: leggere file dal disco e renderizzare HTML da Markdown sono due punti delicati. Per questo sono stati introdotti due strati di protezione verificati da test unitari:
   - Lato server ([`repo-file.guard.ts`](../../src/shared/presentation/repo-file.guard.ts)): allowlist stretta di cartelle (`docs/`, `src/`, `frontend/src/`) ed estensioni (`.ts`, `.html`, `.css`, `.json`, `.md`), con controllo sul percorso canonico dopo `realpathSync`.
   - Lato client ([`markdown-renderer.service.ts`](../../frontend/src/app/learning/infrastructure/markdown-renderer.service.ts) + [`doc-link.resolver.ts`](../../frontend/src/app/learning/domain/doc-link.resolver.ts)): sanitizzazione sistematica con `DOMPurify` (tag eseguibili vietati, protocolli sconosciuti bloccati) e blocco di URL `javascript:` o `data:`.

---

## 2. Come Funziona il Processo di Sviluppo Quasi Autonomo in Questo Progetto

Quando mi hai chiesto di affiancare Angular a NestJS e poi di costruire questa guida, il lavoro non è stato un semplice "genera codice e consegna". È stato seguito un **ciclo di ingegneria chiuso e ripetibile**, in cui ogni modifica viene verificata contro strumenti reali:

### Le 6 Fasi del Ciclo Autonomo

1. **Analisi del Codebase Esistente (prima di scrivere codice)**
   - Lettura dei contratti reali del backend (`src/order/`, `src/product/`, `src/customers/`, `src/payment/`, `src/shared/`), dei DTO, dei codici di ritorno HTTP e della configurazione TypeScript/NestJS.
   - Decisione dei confini architetturali: mai toccare i file del dominio NestJS esistente, lavorare su un branch Git dedicato (`feat/angular-ddd-frontend`), rispecchiare i Bounded Context lato Angular.

2. **Modellazione del Dominio Puro + Test Unitari Deterministici**
   - Ogni nuova logica critica (Value Objects `Money`, `OrderStatus`, `Sku`, `Email`, `ShippingAddress`, geometria C4, resolver dei link Markdown, guardia di confinamento file sul backend) viene isolata in file TypeScript **senza dipendenze dal framework**.
   - I test (`node:test`) girano in ~1.5 secondi su tutti i 17 casi di test: se una regola di dominio o una protezione di sicurezza si rompe, emerge subito prima ancora di compilare Angular.

3. **Implementazione Verticale e Wiring Clean Architecture**
   - Creazione ordinata di Domain → Application (Ports, Use Cases, Signal Facades) → Infrastructure (Adapters HTTP, Renderer) → Presentation (Standalone Components `OnPush`), poi collegamento nel Composition Root ([`app.config.ts`](../../frontend/src/app/app.config.ts)) e nelle rotte ([`app.routes.ts`](../../frontend/src/app/app.routes.ts)).

4. **Compilazione Completa, Lint e Riavvio del Server Reale**
   - Compilazione congiunta del backend NestJS (`nest build`) e del bundle di produzione Angular (`ng build`), verifica linter sui file modificati e riavvio del server sulla porta `3000`.

5. **Verifica Reale nel Browser (Desktop + Mobile) + Ispezione Visiva**
   - Un browser Chromium automatizzato (**Playwright**) apre davvero `http://localhost:3000`, esegue flussi completi (crea cliente/prodotto, aggiunge al carrello, invia ordine, simula webhook Stripe, esplora i C4, apre il drawer codice, testa errori HTTP 400 e blocco path traversal), controlla che la console abbia **0 errori** e scatta screenshot sia a `1440×900` sia a `390×844` (mobile).
   - Gli screenshot vengono **guardati e criticati** per individuare difetti grafici o funzionali invisibili al solo compilatore.

6. **Audit di Sicurezza e Igiene Git**
   - Controllo delle nuove dipendenze npm (`npm audit`), verifica `git status` per assicurarsi che nessun file estraneo (o del dominio backend) sia stato toccato accidentalmente, e commit pulito sul branch.

### Esempi Reali di Problemi Trovati e Risolti Autonomamente Qui

Questo ciclo ha intercettato e risolto problemi concreti che altrimenti sarebbero arrivati rotti in mano tua:

| Problema emerso durante il lavoro | Come è stato scoperto | Come è stato risolto |
| :--- | :--- | :--- |
| **`nest build` provava a compilare `frontend/`** | Errore di compilazione TypeScript al primo build congiunto. | Esclusa `frontend/` in `tsconfig.json` e `tsconfig.build.json`. |
| **Schermata bianca all'avvio di Angular (`NG05104`)** | Prima apertura in browser reale (console Playwright). | Allineato il tag radice in `frontend/src/index.html` con `selector: 'app-root'`. |
| **Mutazioni CQRS `POST`/`PATCH` con corpo vuoto** | Test end-to-end nel browser sui flussi `Clienti`, `Catalogo` e `Ordini`. | Gli adapter HTTP e le Facade Angular ora gestiscono i Command `void` ricaricando i dati tramite le Query di lettura. |
| **Toast sovrapposti all'HTTP Inspector in basso** | Ispezione visiva degli screenshot desktop. | Spostato il contenitore toast in alto a destra (`top-20 right-4`). |
| **Etichette delle frecce strette in C4 L3 e tabelle lunghe tagliate in `06 Angular`** | Ispezione visiva degli screenshot su `/learn`. | Allargati i canali tra le 4 colonne in [`c4-diagram.model.ts`](../../frontend/src/app/learning/domain/c4-diagram.model.ts) e applicato il wrapping pulito ai path nelle tabelle in [`styles.css`](../../frontend/src/styles.css). |

---

## 3. Gemini, Google AI Studio e Antigravity: Come Funzionano in Questo Progetto

Un chiarimento importante per evitare confusione: **Clean Shop a runtime non usa intelligenza artificiale**. Quando navighi `/shop`, `/manage/*` o `/learn`, l'app esegue solo codice TypeScript deterministico (NestJS + Angular + JSON/PostgreSQL).

**Gemini**, **Google AI Studio** e **Antigravity** sono invece i tre livelli dell'ecosistema che lavorano **a tempo di sviluppo** per progettare, scrivere, testare e verificare questo progetto:

| Componente | Che cos'è nel contesto di Clean Shop | Cosa fa concretamente in questo progetto |
| :--- | :--- | :--- |
| **Gemini** | Il **modello multimodale** di ragionamento, codice e visione. | Legge il codebase NestJS e le tue richieste in italiano; progetta i Bounded Context e i layer DDD coerenti; scrive codice TypeScript, test `node:test` e guide `docs/`; **analizza gli screenshot** prodotti dal browser per scovare problemi di layout, testi troncati o sovrapposizioni nei diagrammi C4. |
| **Google AI Studio (Build)** | L'**ambiente cloud di sviluppo, esecuzione e anteprima** che ospita il progetto. | Mette a disposizione il workspace containerizzato con Node.js, Git, NestJS e Angular; esegue il server reale sulla porta `3000` esponendo l'URL di preview live; fornisce gli strumenti controllati con cui il modello può leggere/modificare file, installare pacchetti npm, compilare, riavviare il server ed eseguire verifiche. |
| **Antigravity** | Il **paradigma di sviluppo agentico** (e il modello operativo guidato da agenti Gemini) orientato all'esecuzione autonoma end-to-end. | Trasforma una richiesta ad alto livello (*"affianca Angular con DDD"* o *"costruisci una guida C4 interattiva"*) in un **ciclo agentico completo**: pianificazione, domande chiarificatrici quando servono, modifica coordinata multi-file, esecuzione di test unitari, controllo visivo in un browser reale, auto-correzione dei bug e commit Git finale — senza richiederti di copiare/incollare snippet manualmente. |

### Come Collaborano i Tre Livelli (Flusso di una Richiesta)

1. **Tu dai la direzione nella chat di Google AI Studio** (es. architettura desiderata, tecnologia, branch Git, stile della UI).
2. **Gemini ragiona sul contesto del repository** letto attraverso gli strumenti dell'ambiente, decide quali file creare o modificare nel rispetto di DDD e Clean Architecture e propone eventuali domande di chiarimento prima di partire su task complessi.
3. **Il ciclo agentico (stile Antigravity) esegue e verifica**: invece di fermarsi alla generazione del testo, esegue comandi reali nella sandbox di Google AI Studio — installa pacchetti, lancia `node:test`, compila NestJS e Angular, riavvia il server, apre Playwright, controlla la console e guarda gli screenshot con la visione multimodale di Gemini.
4. **Iterazione prima della consegna**: se un test fallisce, se un endpoint risponde in modo inatteso (come i Command `void` di NestJS) o se un diagramma C4 mostra etichette sovrapposte, il ciclo corregge e ri-verifica prima di riportarti il risultato finale.

---

## 4. Cosa Resta Comunque Centrale nel Ruolo Umano

Anche con un flusso quasi autonomo, ci sono quattro responsabilità che in questo progetto hai guidato direttamente tu e che restano fondamentali in qualsiasi team reale:

- **Direzione di prodotto e vincoli**: hai scelto tu Angular invece di React, Signals + Facade + Use Cases, il branch separato e la sostituzione dei diagrammi Mermaid statici con una vista interattiva.
- **Comprensione dell'architettura**: usare l'AI per generare codice senza capirlo crea debito tecnico; le schede `01` → `07` e l'HTTP Inspector esistono proprio per mantenere pieno controllo mentale su ogni layer.
- **Validazione sul campo**: provare davvero l'app su desktop e iPad resta il test finale insostituibile per ergonomia e usabilità.
- **Sicurezza e produzione**: gestione di segreti reali (`STRIPE_SECRET_KEY`, database PostgreSQL di produzione), policy di accesso e review prima del merge su `main`.

---

## Approfondimenti Correlati in Questa Guida

- [`06 — Angular 19 + DDD & Clean Architecture`](./06-angular-ddd-essentials.md) — mappa speculare tra NestJS e Angular.
- [`05 — Mappa Concetti & Laboratorio`](./05-mappa-concetti-e-laboratorio.md) — esperimenti guidati su CQRS, Saga ed errori di dominio.
- [`Indice Generale & Catalogo REST`](../README.md) — panoramica completa dell'intero sistema Clean Shop.

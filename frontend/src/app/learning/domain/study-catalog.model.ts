export type StudyCategory = 'essentials' | 'paths' | 'architecture';

export interface StudyDocEntry {
  readonly id: string;
  readonly code: string;
  readonly title: string;
  readonly summary: string;
  readonly path: string;
  readonly category: StudyCategory;
}

export const STUDY_DOC_CATALOG: readonly StudyDocEntry[] = [
  {
    id: '01-ts',
    code: '01',
    title: 'TypeScript Essenziale',
    summary: 'readonly, private constructor, Union/Record, Generics, Symbol vs interface.',
    path: 'docs/study/01-typescript-essentials.md',
    category: 'essentials',
  },
  {
    id: '02-nest',
    code: '02',
    title: 'NestJS & CQRS',
    summary: 'Moduli, DI con useFactory, Pipes/DTO, Exception Filters, EventBus e Saga.',
    path: 'docs/study/02-nestjs-essentials.md',
    category: 'essentials',
  },
  {
    id: '03-ddd',
    code: '03',
    title: 'Domain-Driven Design',
    summary: 'Bounded Context, ACL, Value Objects, Aggregate Root, reconstitute, Eventi.',
    path: 'docs/study/03-ddd-essentials.md',
    category: 'essentials',
  },
  {
    id: '04-clean',
    code: '04',
    title: 'Clean Architecture',
    summary: 'Dependency Rule, 4 Layer, Ports & Adapters, Persistence Ignorance, CQRS.',
    path: 'docs/study/04-clean-architecture-essentials.md',
    category: 'essentials',
  },
  {
    id: '05-lab',
    code: '05',
    title: 'Mappa Concetti & Lab',
    summary: 'Tabella completa Concetto → File sorgente e 4 esperimenti guidati.',
    path: 'docs/study/05-mappa-concetti-e-laboratorio.md',
    category: 'essentials',
  },
  {
    id: '06-angular',
    code: '06',
    title: 'Angular 19 + DDD',
    summary: 'Confronto speculare NestJS ↔ Angular, Signals, Facade, Use Cases e InjectionToken.',
    path: 'docs/study/06-angular-ddd-essentials.md',
    category: 'essentials',
  },
  {
    id: '07-meta-ai',
    code: '07',
    title: 'Come è Nata la Guida & AI',
    summary: 'Architettura del contesto learning, ciclo autonomo e ruolo di Gemini, AI Studio e Antigravity.',
    path: 'docs/study/07-come-e-nata-la-guida-e-workflow-ai.md',
    category: 'essentials',
  },
  {
    id: '08-path-ddd',
    code: '08',
    title: 'Percorso Pratico (L1 → L4)',
    summary: '4 livelli di esercizi pratici progressivi su DDD, Clean Arch, DI e Saga.',
    path: 'docs/study/08-percorso-pratico-ddd-clean-arch.md',
    category: 'paths',
  },
  {
    id: '09-path-fullstack',
    code: '09',
    title: 'Percorso Full-Stack TS',
    summary: 'Roadmap in 4 moduli NestJS ↔ Angular + checklist di code review.',
    path: 'docs/study/09-percorso-angular-nestjs-full-stack.md',
    category: 'paths',
  },
  {
    id: '10-official-docs',
    code: '10',
    title: 'Doc Tecnici Ufficiali',
    summary: 'Indice link ufficiali: TypeScript, Angular, NestJS, DDD, C4, Gemini & Antigravity.',
    path: 'docs/study/10-risorse-e-documentazione-ufficiale.md',
    category: 'paths',
  },
  {
    id: 'guide',
    code: 'Percorso',
    title: 'Guida allo Studio',
    summary: 'Ordine consigliato di lettura del codice ed esercizi pratici graduati.',
    path: 'docs/study-guide.md',
    category: 'architecture',
  },
  {
    id: 'flows-adr',
    code: 'ADR',
    title: 'Flussi End-to-End & ADR',
    summary: 'Sequence diagram di Write/Read/Webhook/Saga e decisioni architetturali.',
    path: 'docs/flows-and-adr.md',
    category: 'architecture',
  },
  {
    id: 'c4-4',
    code: 'C4-4',
    title: 'Code & Domain Blocks',
    summary: 'Class diagram del dominio, Value Object FSM, eccezioni e mapping.',
    path: 'docs/c4-4-code-and-domain.md',
    category: 'architecture',
  },
  {
    id: 'c4-3',
    code: 'C4-3',
    title: 'Components & Ports',
    summary: 'Dettaglio dei moduli NestJS, Frontend Angular e tabella token DI.',
    path: 'docs/c4-3-components.md',
    category: 'architecture',
  },
  {
    id: 'c4-2',
    code: 'C4-2',
    title: 'Container & Data Model',
    summary: 'Container SPA/API/DB, ER diagram Drizzle e fallback di configurazione.',
    path: 'docs/c4-2-container.md',
    category: 'architecture',
  },
  {
    id: 'readme',
    code: 'Indice',
    title: 'Panoramica & REST API',
    summary: 'Mappa generale di Clean Shop e catalogo completo degli endpoint REST.',
    path: 'docs/README.md',
    category: 'architecture',
  },
];

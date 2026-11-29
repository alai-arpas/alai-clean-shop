export type C4LevelId =
  | 'l1-context'
  | 'l2-container'
  | 'l3-nestjs'
  | 'l3-angular'
  | 'l4-fsm-saga';

export type C4NodeKind =
  | 'person'
  | 'system'
  | 'container'
  | 'database'
  | 'external'
  | 'presentation'
  | 'application'
  | 'domain'
  | 'infrastructure'
  | 'event'
  | 'state';

export interface C4Boundary {
  readonly id: string;
  readonly label: string;
  readonly subtitle: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly tone?: 'slate' | 'teal' | 'amber' | 'sky';
}

export interface C4Node {
  readonly id: string;
  readonly title: string;
  readonly stereotype: string;
  readonly technology: string;
  readonly summary: string;
  readonly details: string;
  readonly kind: C4NodeKind;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly drillDownTo?: C4LevelId;
  readonly sourceFiles?: readonly string[];
  readonly docPath?: string;
}

export interface C4Edge {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly label: string;
  readonly protocol?: string;
  readonly dashed?: boolean;
  readonly curveOffset?: number;
}

export interface C4Diagram {
  readonly id: C4LevelId;
  readonly shortLabel: string;
  readonly title: string;
  readonly subtitle: string;
  readonly viewBoxWidth: number;
  readonly viewBoxHeight: number;
  readonly boundaries: readonly C4Boundary[];
  readonly nodes: readonly C4Node[];
  readonly edges: readonly C4Edge[];
}

export interface EdgeGeometry {
  readonly path: string;
  readonly labelX: number;
  readonly labelY: number;
}

export function computeEdgeGeometry(
  source: C4Node,
  target: C4Node,
  curveOffset = 0,
): EdgeGeometry {
  const sx = source.x + source.width / 2;
  const sy = source.y + source.height / 2;
  const tx = target.x + target.width / 2;
  const ty = target.y + target.height / 2;

  const dx = tx - sx;
  const dy = ty - sy;

  let startX = sx;
  let startY = sy;
  let endX = tx;
  let endY = ty;

  if (Math.abs(dx) >= Math.abs(dy)) {
    startX = dx >= 0 ? source.x + source.width : source.x;
    endX = dx >= 0 ? target.x : target.x + target.width;
  } else {
    startY = dy >= 0 ? source.y + source.height : source.y;
    endY = dy >= 0 ? target.y : target.y + target.height;
  }

  const midX = (startX + endX) / 2;
  const midY = (startY + endY) / 2;
  const len = Math.hypot(endX - startX, endY - startY) || 1;
  const nx = -(endY - startY) / len;
  const ny = (endX - startX) / len;

  const ctrlX = midX + nx * curveOffset;
  const ctrlY = midY + ny * curveOffset;

  // Point at t=0.5 on quadratic Bezier
  const labelX = 0.25 * startX + 0.5 * ctrlX + 0.25 * endX;
  const labelY = 0.25 * startY + 0.5 * ctrlY + 0.25 * endY;

  const path =
    curveOffset === 0
      ? `M ${startX} ${startY} L ${endX} ${endY}`
      : `M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${endX} ${endY}`;

  return { path, labelX, labelY };
}

export const C4_DIAGRAMS: readonly C4Diagram[] = [
  {
    id: 'l1-context',
    shortLabel: 'L1 Context',
    title: 'C4 Livello 1 — System Context',
    subtitle:
      'Vista ad alto livello: chi utilizza Clean Shop e con quali sistemi esterni comunica. Clicca su Clean Shop per scendere al Livello 2.',
    viewBoxWidth: 1080,
    viewBoxHeight: 540,
    boundaries: [],
    nodes: [
      {
        id: 'actor-user',
        title: 'Cliente / Admin',
        stereotype: 'Persona',
        technology: 'Browser Desktop / iPad',
        summary: 'Sfoglia il catalogo, invia ordini, simula pagamenti e studia l’architettura.',
        details:
          'Interagisce con lo storefront Angular e con gli strumenti di osservabilità (HTTP Inspector, feed Domain Events e schede di studio integrate).',
        kind: 'person',
        x: 60,
        y: 195,
        width: 240,
        height: 130,
        docPath: 'docs/c4-1-context.md',
      },
      {
        id: 'sys-cleanshop',
        title: 'Clean Shop System',
        stereotype: 'Software System',
        technology: 'Angular 19 + NestJS 11 + DDD/CQRS',
        summary: 'E-commerce didattico full-stack con Clean Architecture, Ports & Adapters e Saga.',
        details:
          'Comprende la SPA Angular 19 e il monolite modulare NestJS su porta 3000. Gestisce clienti, prodotti, ordini (FSM), pagamenti e notifiche eventi.',
        kind: 'system',
        x: 390,
        y: 175,
        width: 290,
        height: 170,
        drillDownTo: 'l2-container',
        sourceFiles: ['src/app.module.ts', 'frontend/src/app/app.config.ts'],
        docPath: 'docs/c4-1-context.md',
      },
      {
        id: 'ext-stripe',
        title: 'Stripe API (o Mock)',
        stereotype: 'External System',
        technology: 'Checkout Sessions + Webhook',
        summary: 'Elabora i pagamenti e notifica checkout.session.completed.',
        details:
          'In modalità locale senza chiavi Stripe, MockPaymentGatewayAdapter sostituisce StripePaymentAdapter tramite Dependency Inversion senza toccare Domain o Application.',
        kind: 'external',
        x: 780,
        y: 80,
        width: 240,
        height: 135,
        sourceFiles: [
          'src/payment/infrastructure/adapters/mock-payment-gateway.adapter.ts',
          'src/payment/infrastructure/adapters/stripe-payment.adapter.ts',
        ],
        docPath: 'docs/c4-1-context.md',
      },
      {
        id: 'ext-smtp',
        title: 'SMTP Server (o JSON Log)',
        stereotype: 'External System',
        technology: 'Nodemailer / JsonNotificationAdapter',
        summary: 'Recapita le notifiche transazionali scatenate dai Domain Events.',
        details:
          'Quando SMTP_HOST non è configurato, JsonNotificationAdapter persiste le notifiche in data/notifications.json rendendole visibili nella scheda Eventi.',
        kind: 'external',
        x: 780,
        y: 300,
        width: 240,
        height: 135,
        sourceFiles: [
          'src/customers/infrastructure/adapters/json-notification.adapter.ts',
          'src/customers/customer.module.ts',
        ],
        docPath: 'docs/c4-1-context.md',
      },
    ],
    edges: [
      {
        id: 'e1',
        from: 'actor-user',
        to: 'sys-cleanshop',
        label: 'Usa UI / REST',
        protocol: 'HTTPS :3000',
      },
      {
        id: 'e2',
        from: 'sys-cleanshop',
        to: 'ext-stripe',
        label: 'Crea Checkout',
        protocol: 'Stripe SDK',
        curveOffset: -28,
      },
      {
        id: 'e3',
        from: 'ext-stripe',
        to: 'sys-cleanshop',
        label: 'Webhook conferma',
        protocol: 'POST /payments/webhook',
        dashed: true,
        curveOffset: -28,
      },
      {
        id: 'e4',
        from: 'sys-cleanshop',
        to: 'ext-smtp',
        label: 'Notifiche eventi',
        protocol: 'NotificationPort',
      },
    ],
  },
  {
    id: 'l2-container',
    shortLabel: 'L2 Container',
    title: 'C4 Livello 2 — Container Diagram',
    subtitle:
      'Le unità eseguibili e i data store di Clean Shop. Clicca su Angular SPA o NestJS API per ispezionare i componenti interni (Livello 3).',
    viewBoxWidth: 1120,
    viewBoxHeight: 620,
    boundaries: [
      {
        id: 'b-system',
        label: 'Clean Shop System',
        subtitle: 'Servito su 0.0.0.0:3000',
        x: 240,
        y: 35,
        width: 620,
        height: 550,
        tone: 'teal',
      },
    ],
    nodes: [
      {
        id: 'l2-user',
        title: 'Cliente / Studente',
        stereotype: 'Persona',
        technology: 'Browser / iPad',
        summary: 'Naviga /shop, /manage/* e /learn.',
        details: 'Accede alla SPA Angular servita da NestJS e osserva il traffico HTTP in tempo reale.',
        kind: 'person',
        x: 25,
        y: 235,
        width: 180,
        height: 120,
      },
      {
        id: 'l2-angular',
        title: 'Clean Shop Web',
        stereotype: 'Container · SPA',
        technology: 'Angular 19 · Signals · Tailwind',
        summary: '5 Bounded Context DDD client-side + HTTP Inspector + Guida C4.',
        details:
          'Organizzato con Domain puro (0 import @angular), Use Case dedicati, Signal Facade e Gateway Port con InjectionToken. Clicca per esplorare il Livello 3.',
        kind: 'container',
        x: 270,
        y: 95,
        width: 260,
        height: 155,
        drillDownTo: 'l3-angular',
        sourceFiles: [
          'frontend/src/app/app.config.ts',
          'frontend/src/app/app.routes.ts',
        ],
        docPath: 'docs/study/06-angular-ddd-essentials.md',
      },
      {
        id: 'l2-nestjs',
        title: 'Clean Shop API',
        stereotype: 'Container · NestJS',
        technology: 'NestJS 11 · @nestjs/cqrs',
        summary: '4 Bounded Context (Customer, Product, Order, Payment) + EventBus & Saga.',
        details:
          'Espone REST API (/products, /customers, /orders, /payments) e serve il bundle statico Angular. Clicca per esplorare i 4 layer Clean Architecture.',
        kind: 'container',
        x: 270,
        y: 355,
        width: 260,
        height: 165,
        drillDownTo: 'l3-nestjs',
        sourceFiles: ['src/main.ts', 'src/app.module.ts'],
        docPath: 'docs/c4-2-container.md',
      },
      {
        id: 'l2-json',
        title: 'JSON File Store',
        stereotype: 'Data Store (Attivo)',
        technology: 'data/*.json · JsonFileStore',
        summary: 'Persistenza zero-config su file JSON con coda sequenziale.',
        details:
          'Implementa tutte le Repository Port senza modificare Domain o Application: dimostrazione concreta della Dependency Rule.',
        kind: 'database',
        x: 600,
        y: 95,
        width: 230,
        height: 125,
        sourceFiles: [
          'src/shared/infrastructure/database/json/json-file.store.ts',
          'src/order/infrastructure/adapters/json-order.repository.ts',
        ],
        docPath: 'docs/study/05-mappa-concetti-e-laboratorio.md',
      },
      {
        id: 'l2-pg',
        title: 'PostgreSQL',
        stereotype: 'Data Store (Produzione)',
        technology: 'PostgreSQL + Drizzle ORM',
        summary: 'Persistenza relazionale ACID con transazioni su orders + order_items.',
        details: 'Tutti gli importi monetari sono salvati come integer in centesimi.',
        kind: 'database',
        x: 600,
        y: 255,
        width: 230,
        height: 120,
        sourceFiles: [
          'src/order/infrastructure/adapters/drizzle-order.repository.ts',
        ],
        docPath: 'docs/c4-2-container.md',
      },
      {
        id: 'l2-mongo',
        title: 'MongoDB',
        stereotype: 'Data Store (Opzionale)',
        technology: 'MongoDB Driver (DATABASE=mongodb)',
        summary: 'Persistenza documentale intercambiabile per ProductModule.',
        details: 'Switch a runtime via useFactory sul token PRODUCT_REPOSITORY.',
        kind: 'database',
        x: 600,
        y: 410,
        width: 230,
        height: 120,
        sourceFiles: [
          'src/product/product.module.ts',
          'src/product/infrastructure/adapters/mongo-product.repository.ts',
        ],
      },
      {
        id: 'l2-ext',
        title: 'Stripe & SMTP',
        stereotype: 'External Services',
        technology: 'Gateway & Email (o Mock)',
        summary: 'Pagamenti checkout/webhook e notifiche email.',
        details: 'Sostituiti automaticamente dai mock adapter quando mancano le credenziali.',
        kind: 'external',
        x: 900,
        y: 375,
        width: 195,
        height: 125,
      },
    ],
    edges: [
      { id: 'c1', from: 'l2-user', to: 'l2-angular', label: 'Browser UI', protocol: '/shop, /learn' },
      { id: 'c2', from: 'l2-angular', to: 'l2-nestjs', label: 'REST JSON', protocol: 'HttpClient' },
      { id: 'c3', from: 'l2-nestjs', to: 'l2-json', label: 'Mock Mode', protocol: 'File I/O' },
      { id: 'c4', from: 'l2-nestjs', to: 'l2-pg', label: 'Drizzle ORM', protocol: 'SQL :5432', dashed: true },
      { id: 'c5', from: 'l2-nestjs', to: 'l2-mongo', label: 'Products only', protocol: 'Mongo :27017', dashed: true },
      { id: 'c6', from: 'l2-nestjs', to: 'l2-ext', label: 'Port Adapters', protocol: 'HTTPS / Mock' },
    ],
  },
  {
    id: 'l3-nestjs',
    shortLabel: 'L3 NestJS',
    title: 'C4 Livello 3 — NestJS Clean Architecture (Zoom OrderModule)',
    subtitle:
      'I 4 layer concentrici della Clean Architecture nel backend: tutte le frecce di dipendenza puntano verso Domain e Application Ports.',
    viewBoxWidth: 1240,
    viewBoxHeight: 620,
    boundaries: [
      {
        id: 'b-pres',
        label: '1. Presentation',
        subtitle: 'src/order/presentation',
        x: 20,
        y: 45,
        width: 240,
        height: 530,
        tone: 'slate',
      },
      {
        id: 'b-app',
        label: '2. Application (CQRS)',
        subtitle: 'src/order/application',
        x: 335,
        y: 45,
        width: 270,
        height: 530,
        tone: 'sky',
      },
      {
        id: 'b-dom',
        label: '3. Domain (Pure TS)',
        subtitle: 'src/order/domain',
        x: 680,
        y: 45,
        width: 235,
        height: 530,
        tone: 'teal',
      },
      {
        id: 'b-inf',
        label: '4. Infrastructure',
        subtitle: 'src/order/infrastructure',
        x: 985,
        y: 45,
        width: 235,
        height: 530,
        tone: 'amber',
      },
    ],
    nodes: [
      {
        id: 'n-ctrl',
        title: 'OrderController',
        stereotype: 'Presentation',
        technology: 'POST/GET/PATCH /orders',
        summary: 'Valida DTO e invia Command/Query sul bus CQRS.',
        details:
          'Controller sottile: zero logica di business. Converte gli aggregati di lettura con OrderResponseDto.fromDomain().',
        kind: 'presentation',
        x: 40,
        y: 120,
        width: 200,
        height: 140,
        sourceFiles: [
          'src/order/presentation/order.controller.ts',
          'src/order/presentation/dtos/place-order.dto.ts',
        ],
      },
      {
        id: 'n-filter',
        title: 'Exception Filters',
        stereotype: 'Cross-Cutting HTTP',
        technology: 'Domain → 400 · App → 404/409',
        summary: 'Traduce eccezioni pure di dominio in status HTTP.',
        details: 'Permette al dominio di lanciare DomainException senza sapere nulla di HTTP o Express.',
        kind: 'presentation',
        x: 40,
        y: 350,
        width: 200,
        height: 130,
        sourceFiles: [
          'src/shared/infrastructure/filters/domain-exception.filter.ts',
          'src/shared/infrastructure/filters/application-exception.filter.ts',
        ],
      },
      {
        id: 'n-cmd',
        title: 'Command & Query Handlers',
        stereotype: 'Use Cases (CQRS)',
        technology: 'Place/Confirm/Ship/Deliver/Cancel',
        summary: 'Orchestra un singolo caso d’uso, salva sul repository e fa commit() degli eventi.',
        details:
          'Dipende solo dalle interfacce Port (ORDER_REPOSITORY, CUSTOMER, PRODUCT) e mai dagli adapter concreti.',
        kind: 'application',
        x: 355,
        y: 95,
        width: 230,
        height: 135,
        sourceFiles: [
          'src/order/application/use-cases/place-order/place-order.handler.ts',
          'src/order/application/use-cases/confirm-order/confirm-order.handler.ts',
        ],
      },
      {
        id: 'n-saga',
        title: 'OrderFulfillmentSaga',
        stereotype: '@Saga() RxJS',
        technology: 'PaymentCompleted → ConfirmOrder',
        summary: 'Collega Payment e Order in modo asincrono senza dipendenze circolari.',
        details: 'Intercetta PaymentCompletedEvent sull’EventBus globale e lancia ConfirmOrderCommand.',
        kind: 'event',
        x: 355,
        y: 260,
        width: 230,
        height: 120,
        drillDownTo: 'l4-fsm-saga',
        sourceFiles: ['src/order/application/sagas/order-fulfillment.saga.ts'],
      },
      {
        id: 'n-ports',
        title: 'Ports & Symbol Tokens',
        stereotype: 'Dependency Inversion',
        technology: 'ORDER_REPOSITORY · CUSTOMER · PRODUCT',
        summary: 'Contratti astratti definiti dal layer Application.',
        details: 'I Symbol sopravvivono al type erasure TypeScript e guidano la DI di NestJS.',
        kind: 'application',
        x: 355,
        y: 410,
        width: 230,
        height: 125,
        sourceFiles: [
          'src/order/application/ports/order.repository.port.ts',
          'src/order/application/ports/customer.port.ts',
        ],
      },
      {
        id: 'n-order',
        title: 'Order Aggregate Root',
        stereotype: 'Domain Entity',
        technology: 'place() · reconstitute() · apply()',
        summary: 'Protegge gli invarianti, possiede OrderItem ed emette Domain Events.',
        details: 'Zero import da Drizzle, Express o database. Unico punto di mutazione dell’aggregato.',
        kind: 'domain',
        x: 700,
        y: 115,
        width: 195,
        height: 145,
        sourceFiles: [
          'src/order/domain/entities/order.entity.ts',
          'src/order/domain/entities/order-item.entity.ts',
        ],
      },
      {
        id: 'n-vos',
        title: 'Value Objects (FSM)',
        stereotype: 'Pure TypeScript',
        technology: 'OrderStatus · Money · ShippingAddress',
        summary: 'Immutabili, auto-validanti e privi di identità propria.',
        details: 'OrderStatus incapsula la matrice VALID_TRANSITIONS; Money lavora in centesimi.',
        kind: 'domain',
        x: 700,
        y: 330,
        width: 195,
        height: 145,
        drillDownTo: 'l4-fsm-saga',
        sourceFiles: [
          'src/order/domain/value-objects/order-status.vo.ts',
          'src/shared/domain/value-objects/money.vo.ts',
        ],
      },
      {
        id: 'n-repo',
        title: 'Json / Drizzle OrderRepo',
        stereotype: 'Persistence Adapter',
        technology: 'implements OrderRepositoryPort',
        summary: 'Mappa toPersistence / toDomain nascondendo il DB al dominio.',
        details: 'Sostituibile a runtime in OrderModule tramite useFactory senza toccare gli handler.',
        kind: 'infrastructure',
        x: 1005,
        y: 125,
        width: 195,
        height: 145,
        sourceFiles: [
          'src/order/infrastructure/adapters/json-order.repository.ts',
          'src/order/infrastructure/adapters/drizzle-order.repository.ts',
          'src/order/order.module.ts',
        ],
      },
      {
        id: 'n-acl',
        title: 'Customer & Product ACL',
        stereotype: 'Anti-Corruption Layer',
        technology: 'implements CustomerPort / ProductPort',
        summary: 'Traduce i dati degli altri Bounded Context nel linguaggio di Order.',
        details: 'Impedisce alle entità di Customer o Product di contaminare il dominio di Order.',
        kind: 'infrastructure',
        x: 1005,
        y: 340,
        width: 195,
        height: 145,
        sourceFiles: [
          'src/order/infrastructure/adapters/customer.adapter.ts',
          'src/order/infrastructure/adapters/product.adapter.ts',
        ],
      },
    ],
    edges: [
      { id: 'n1', from: 'n-ctrl', to: 'n-cmd', label: 'CQRS Bus' },
      { id: 'n2', from: 'n-saga', to: 'n-cmd', label: 'ConfirmCmd', dashed: true },
      { id: 'n3', from: 'n-cmd', to: 'n-order', label: 'Muta stato' },
      { id: 'n4', from: 'n-order', to: 'n-vos', label: 'Usa VO' },
      { id: 'n5', from: 'n-cmd', to: 'n-ports', label: 'Usa Port' },
      { id: 'n6', from: 'n-repo', to: 'n-ports', label: 'DIP', dashed: true, curveOffset: 42 },
      { id: 'n7', from: 'n-acl', to: 'n-ports', label: 'DIP', dashed: true, curveOffset: 24 },
      { id: 'n8', from: 'n-order', to: 'n-filter', label: 'DomainErr', dashed: true, curveOffset: -45 },
    ],
  },
  {
    id: 'l3-angular',
    shortLabel: 'L3 Angular',
    title: 'C4 Livello 3 — Angular 19 DDD & Clean Architecture',
    subtitle:
      'Struttura simmetrica al backend: Standalone Components, Signal Facades, Use Cases dedicati, InjectionToken Ports e Domain 100% puro.',
    viewBoxWidth: 1240,
    viewBoxHeight: 620,
    boundaries: [
      {
        id: 'ab-pres',
        label: '1. Presentation',
        subtitle: 'Standalone + OnPush',
        x: 20,
        y: 45,
        width: 240,
        height: 530,
        tone: 'slate',
      },
      {
        id: 'ab-app',
        label: '2. Application',
        subtitle: 'Signals + Use Cases + Ports',
        x: 335,
        y: 45,
        width: 270,
        height: 530,
        tone: 'sky',
      },
      {
        id: 'ab-dom',
        label: '3. Domain (0 @angular)',
        subtitle: 'Pure TypeScript + node:test',
        x: 680,
        y: 45,
        width: 235,
        height: 530,
        tone: 'teal',
      },
      {
        id: 'ab-inf',
        label: '4. Infrastructure',
        subtitle: 'HTTP Adapters + Interceptor',
        x: 985,
        y: 45,
        width: 235,
        height: 530,
        tone: 'amber',
      },
    ],
    nodes: [
      {
        id: 'a-pages',
        title: 'Storefront & Management UI',
        stereotype: 'Standalone Components',
        technology: 'Catalog · Orders · Customers · Events · Learn',
        summary: 'Componenti sottili con @if/@for, zero logica HTTP diretta.',
        details: 'Leggono i Signal in sola lettura dalle Facade e inoltrano le azioni dell’utente.',
        kind: 'presentation',
        x: 40,
        y: 110,
        width: 200,
        height: 150,
        sourceFiles: [
          'frontend/src/app/product/presentation/catalog-page.component.ts',
          'frontend/src/app/order/presentation/orders-page.component.ts',
          'frontend/src/app/order/presentation/cart-drawer.component.ts',
        ],
      },
      {
        id: 'a-shell',
        title: 'Shell & HTTP Inspector',
        stereotype: 'Shared Presentation',
        technology: 'TopBar · HttpInspector · Toasts',
        summary: 'Navigazione 3-zone, drawer traffico REST e feedback accessibili.',
        details: 'Osserva HttpTraceStore in tempo reale senza accoppiarsi agli Use Case.',
        kind: 'presentation',
        x: 40,
        y: 340,
        width: 200,
        height: 145,
        sourceFiles: [
          'frontend/src/app/shared/presentation/top-bar.component.ts',
          'frontend/src/app/shared/presentation/http-inspector.component.ts',
        ],
      },
      {
        id: 'a-facade',
        title: 'Signal Facades',
        stereotype: 'Reactive State',
        technology: 'signal() · computed() · asReadonly()',
        summary: 'ProductFacade, OrderFacade, CartFacade, CustomerFacade, PaymentEventsFacade, LearningFacade.',
        details: 'Unico punto di accesso per la UI: gestisce stato loading/error e ricarica le Query dopo ogni Command CQRS.',
        kind: 'application',
        x: 355,
        y: 95,
        width: 230,
        height: 145,
        sourceFiles: [
          'frontend/src/app/order/application/facades/order.facade.ts',
          'frontend/src/app/order/application/facades/cart.facade.ts',
          'frontend/src/app/payment/application/facades/payment-events.facade.ts',
        ],
      },
      {
        id: 'a-uc',
        title: 'Dedicated Use Cases',
        stereotype: 'Application Logic',
        technology: 'PlaceOrder · TransitionOrder · RegisterCustomer',
        summary: 'Una classe per azione di business: valida i Value Object e chiama la Port.',
        details: 'Privi di stato UI; iniettano solo il relativo InjectionToken tramite inject().',
        kind: 'application',
        x: 355,
        y: 270,
        width: 230,
        height: 120,
        sourceFiles: [
          'frontend/src/app/order/application/use-cases/place-order.use-case.ts',
          'frontend/src/app/order/application/use-cases/transition-order.use-case.ts',
        ],
      },
      {
        id: 'a-port',
        title: 'Gateway Ports',
        stereotype: 'InjectionToken<T>',
        technology: 'PRODUCT / ORDER / CUSTOMER / PAYMENT / LEARNING',
        summary: 'Equivalente Angular dei Symbol token di NestJS.',
        details: 'Permette di sostituire gli HTTP adapter con mock in app.config.ts senza toccare Facade o Use Case.',
        kind: 'application',
        x: 355,
        y: 420,
        width: 230,
        height: 115,
        sourceFiles: [
          'frontend/src/app/order/application/ports/order.gateway.port.ts',
          'frontend/src/app/app.config.ts',
        ],
      },
      {
        id: 'a-dom',
        title: 'Entities & Value Objects',
        stereotype: 'Pure TypeScript',
        technology: 'Money · OrderStatus · Sku · Email · ShippingAddress',
        summary: 'Zero import da @angular/* — testati direttamente con node:test.',
        details: 'Condividono gli stessi invarianti del backend (centesimi, ISO-2 country, matrice FSM).',
        kind: 'domain',
        x: 700,
        y: 220,
        width: 195,
        height: 175,
        sourceFiles: [
          'frontend/src/app/shared/domain/money.vo.ts',
          'frontend/src/app/order/domain/order-status.vo.ts',
          'frontend/src/app/order/domain/order.domain.test.ts',
        ],
      },
      {
        id: 'a-http',
        title: 'HTTP Adapters',
        stereotype: 'Infrastructure',
        technology: 'HttpClient + DTO ↔ Domain Mapping',
        summary: 'Implementano le Gateway Port chiamando le REST API NestJS.',
        details: 'Convertono i JSON in entità ricche tramite reconstitute() e gestiscono i Command void CQRS.',
        kind: 'infrastructure',
        x: 1005,
        y: 120,
        width: 195,
        height: 150,
        sourceFiles: [
          'frontend/src/app/order/infrastructure/http-order.adapter.ts',
          'frontend/src/app/payment/infrastructure/http-payment.adapter.ts',
        ],
      },
      {
        id: 'a-inter',
        title: 'httpTraceInterceptor',
        stereotype: 'HttpInterceptorFn',
        technology: 'Observability Cross-Cutting',
        summary: 'Cattura metodo, URL, status, latenza e JSON di ogni chiamata.',
        details: 'Alimentando HttpTraceStore permette di studiare in diretta ogni Command, Query ed errore HTTP 400.',
        kind: 'infrastructure',
        x: 1005,
        y: 345,
        width: 195,
        height: 140,
        sourceFiles: [
          'frontend/src/app/shared/infrastructure/http-trace.interceptor.ts',
          'frontend/src/app/shared/application/http-trace.store.ts',
        ],
      },
    ],
    edges: [
      { id: 'a1', from: 'a-pages', to: 'a-facade', label: 'Signals' },
      { id: 'a2', from: 'a-facade', to: 'a-uc', label: 'execute()' },
      { id: 'a3', from: 'a-uc', to: 'a-dom', label: 'Valida VO' },
      { id: 'a4', from: 'a-uc', to: 'a-port', label: 'inject()' },
      { id: 'a5', from: 'a-http', to: 'a-port', label: 'DIP', dashed: true, curveOffset: 42 },
      { id: 'a6', from: 'a-http', to: 'a-inter', label: 'Interceptor', dashed: true },
      { id: 'a7', from: 'a-inter', to: 'a-shell', label: 'TraceStore', dashed: true, curveOffset: 48 },
    ],
  },
  {
    id: 'l4-fsm-saga',
    shortLabel: 'L4 FSM & Saga',
    title: 'C4 Livello 4 — OrderStatus FSM & Flusso Saga CQRS',
    subtitle:
      'Come la macchina a stati finiti protegge l’ordine e come il webhook Stripe scatena la Saga cross-context fino alla notifica persistita.',
    viewBoxWidth: 1120,
    viewBoxHeight: 600,
    boundaries: [
      {
        id: 'fb-saga',
        label: 'Flusso Event-Driven (Payment → Order)',
        subtitle: 'Nessun import diretto tra i moduli',
        x: 35,
        y: 40,
        width: 1050,
        height: 205,
        tone: 'sky',
      },
      {
        id: 'fb-fsm',
        label: 'Macchina a Stati Finiti (OrderStatus Value Object)',
        subtitle: 'Transizioni illegali rifiutate con DomainException → HTTP 400',
        x: 35,
        y: 280,
        width: 1050,
        height: 285,
        tone: 'teal',
      },
    ],
    nodes: [
      {
        id: 's-webhook',
        title: '1. POST /payments/webhook',
        stereotype: 'PaymentController',
        technology: 'checkout.session.completed',
        summary: 'Verifica firma (o mock) ed esegue ConfirmPaymentCommand.',
        details: 'Idempotente: se il pagamento è già succeeded, ConfirmPaymentHandler esce senza errori.',
        kind: 'presentation',
        x: 60,
        y: 95,
        width: 215,
        height: 115,
        sourceFiles: [
          'src/payment/presentation/payment.controller.ts',
          'src/payment/application/use-cases/confirm-payment/confirm-payment.handler.ts',
        ],
      },
      {
        id: 's-ev-pay',
        title: '2. PaymentCompletedEvent',
        stereotype: 'Domain Event',
        technology: 'EventBus (RxJS)',
        summary: 'Emesso da Payment.complete() solo dopo il salvataggio.',
        details: 'Trasporta paymentId e orderId come fatto immutabile già avvenuto.',
        kind: 'event',
        x: 325,
        y: 95,
        width: 210,
        height: 115,
        sourceFiles: ['src/payment/domain/events/payment-completed.event.ts'],
      },
      {
        id: 's-saga',
        title: '3. OrderFulfillmentSaga',
        stereotype: '@Saga() RxJS',
        technology: 'ofType(PaymentCompletedEvent)',
        summary: 'Reagisce all’evento e genera ConfirmOrderCommand.',
        details: 'Orchestrazione reattiva: OrderModule non importa mai PaymentModule.',
        kind: 'application',
        x: 585,
        y: 95,
        width: 210,
        height: 115,
        sourceFiles: ['src/order/application/sagas/order-fulfillment.saga.ts'],
      },
      {
        id: 's-notif',
        title: '4. OrderConfirmedEvent',
        stereotype: 'Event Handler → Notifica',
        technology: 'OrderConfirmedHandler',
        summary: 'Registra "Order Ready to Ship" in data/notifications.json.',
        details: 'Visibile istantaneamente nella vista Eventi dell’app Angular.',
        kind: 'event',
        x: 845,
        y: 95,
        width: 215,
        height: 115,
        sourceFiles: ['src/order/application/events/order-confirmed.handler.ts'],
      },
      {
        id: 'st-pending',
        title: 'pending',
        stereotype: 'Stato Iniziale',
        technology: 'Order.place()',
        summary: 'Ordine appena creato, in attesa di pagamento o conferma.',
        details: 'Transizioni permesse: confirmed, cancelled. Provare ship() genera HTTP 400.',
        kind: 'state',
        x: 70,
        y: 340,
        width: 185,
        height: 100,
        sourceFiles: ['src/order/domain/value-objects/order-status.vo.ts'],
      },
      {
        id: 'st-confirmed',
        title: 'confirmed',
        stereotype: 'Pagato / Confermato',
        technology: 'order.confirm()',
        summary: 'Pronto per la spedizione con codice tracking.',
        details: 'Transizioni permesse: shipped, cancelled.',
        kind: 'state',
        x: 335,
        y: 340,
        width: 185,
        height: 100,
        sourceFiles: ['frontend/src/app/order/domain/order-status.vo.ts'],
      },
      {
        id: 'st-shipped',
        title: 'shipped',
        stereotype: 'In Transito',
        technology: 'order.ship(tracking)',
        summary: 'Affidato al corriere con tracking obbligatorio.',
        details: 'Transizioni permesse: solo delivered (non è più annullabile!).',
        kind: 'state',
        x: 600,
        y: 340,
        width: 185,
        height: 100,
      },
      {
        id: 'st-delivered',
        title: 'delivered',
        stereotype: 'Stato Terminale',
        technology: 'order.deliver()',
        summary: 'Consegnato al cliente. Nessuna ulteriore transizione ammessa.',
        details: 'VALID_TRANSITIONS.delivered = [].',
        kind: 'domain',
        x: 865,
        y: 340,
        width: 185,
        height: 100,
      },
      {
        id: 'st-cancelled',
        title: 'cancelled',
        stereotype: 'Stato Terminale',
        technology: 'order.cancel(reason)',
        summary: 'Annullabile solo da pending o confirmed.',
        details: 'VALID_TRANSITIONS.cancelled = [].',
        kind: 'external',
        x: 335,
        y: 475,
        width: 185,
        height: 75,
      },
    ],
    edges: [
      { id: 'f1', from: 's-webhook', to: 's-ev-pay', label: 'apply() + commit()' },
      { id: 'f2', from: 's-ev-pay', to: 's-saga', label: 'RxJS stream' },
      { id: 'f3', from: 's-saga', to: 's-notif', label: 'ConfirmOrder → Event' },
      { id: 'f4', from: 's-saga', to: 'st-confirmed', label: 'Transita stato', dashed: true, curveOffset: -20 },
      { id: 'f5', from: 'st-pending', to: 'st-confirmed', label: 'confirm()' },
      { id: 'f6', from: 'st-confirmed', to: 'st-shipped', label: 'ship(trk)' },
      { id: 'f7', from: 'st-shipped', to: 'st-delivered', label: 'deliver()' },
      { id: 'f8', from: 'st-pending', to: 'st-cancelled', label: 'cancel()', dashed: true },
      { id: 'f9', from: 'st-confirmed', to: 'st-cancelled', label: 'cancel()', dashed: true },
    ],
  },
];

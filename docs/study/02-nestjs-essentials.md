# 02 — NestJS Essenziale per Capire Clean Shop

**Navigazione:** [Indice](../README.md) · [C4-1 Context](../c4-1-context.md) · [C4-2 Container](../c4-2-container.md) · [C4-3 Components](../c4-3-components.md) · [C4-4 Code](../c4-4-code-and-domain.md) · [Flussi & ADR](../flows-and-adr.md) · [Guida Studio](../study-guide.md) · [01 TS](./01-typescript-essentials.md) · **02 NestJS** · [03 DDD](./03-ddd-essentials.md) · [04 Clean Arch](./04-clean-architecture-essentials.md) · [05 Mappa & Lab](./05-mappa-concetti-e-laboratorio.md) · [06 Angular](./06-angular-ddd-essentials.md)

Questa scheda spiega **esattamente** i mattoni di NestJS usati in questo progetto e come si collegano tra loro, tralasciando ciò che il repository non utilizza (Guards, Interceptors, WebSockets, Microservices).

---

## 1. Bootstrap dell'applicazione ([`src/main.ts`](../../src/main.ts))

[`src/main.ts`](../../src/main.ts) è il punto di ingresso. Crea l'app Express gestita da NestJS partendo dal modulo radice `AppModule` e registra 3 configurazioni globali:

1. **`rawBody: true`**: dice a NestJS di conservare il body HTTP grezzo (Buffer) oltre al JSON parsato. Serve **solo** a `POST /payments/webhook` per verificare la firma crittografica di Stripe.
2. **`app.useGlobalPipes(new ValidationPipe({ whitelist: true }))`**: valida automaticamente tutti i DTO in ingresso tramite `class-validator` e scarta qualsiasi campo JSON extra non dichiarato nel DTO.
3. **`app.useGlobalFilters(new ApplicationExceptionFilter(), new DomainExceptionFilter())`**: intercetta eccezioni lanciate in qualsiasi punto del codice e le converte in risposte HTTP coerenti.

> Approfondimento: [NestJS Docs — First Steps](https://docs.nestjs.com/first-steps)

---

## 2. Moduli (`@Module`) e Incapsulamento

In NestJS un'app è un albero di moduli che parte da `AppModule` ([`src/app.module.ts`](../../src/app.module.ts)). Ogni modulo definisce 4 array:

| Campo `@Module` | Significato | Esempio in [`src/order/order.module.ts`](../../src/order/order.module.ts) |
| :--- | :--- | :--- |
| **`imports`** | Altri moduli di cui vogliamo usare i provider esportati | `[CustomerModule, ProductModule]` |
| **`controllers`** | Classi che espongono route HTTP | `[OrderController]` |
| **`providers`** | Servizi, handler, repository e Saga istanziati da NestJS | `[...CommandHandlers, ...EventHandlers, ...QueryHandlers, OrderFulfillmentSaga, ...]` |
| **`exports`** | Sottoinsieme di `providers` reso visibile ai moduli che importano questo modulo | `[ORDER_REPOSITORY]` |

* **`@Global()`**: usato su `DrizzleModule` e `MongoModule` (e `ConfigModule.forRoot({ isGlobal: true })`). Un modulo globale viene importato una sola volta in `AppModule` e i suoi `exports` sono disponibili ovunque.

> Approfondimento: [NestJS Docs — Modules](https://docs.nestjs.com/modules)

---

## 3. Dependency Injection (DI) e Custom Providers

NestJS gestisce la creazione delle istanze e le "inietta" nei costruttori. Nel repo vedi **3 forme** di registrazione di un provider:

1. **Standard (classe = token)**:
   ```ts
   providers: [OrderFulfillmentSaga] // classe decorata con @Injectable()
   ```
2. **Custom Provider `useClass`** (collega un `Symbol` a una classe concreta):
   📄 Apri il file: [`src/order/order.module.ts`](../../src/order/order.module.ts)

   ```ts
   // src/order/order.module.ts
   { provide: ORDER_REPOSITORY, useClass: DrizzleOrderRepository }
   ```
3. **Custom Provider `useFactory`** (sceglie l'istanza a runtime usando altre dipendenze elencate in `inject`):
   📄 Apri il file: [`src/product/product.module.ts`](../../src/product/product.module.ts)

   ```ts
   // src/product/product.module.ts
   {
     provide: PRODUCT_REPOSITORY,
     useFactory: (configService, mongoRepo, drizzleRepo) =>
       configService.get('DATABASE') === 'mongodb' ? mongoRepo : drizzleRepo,
     inject: [ConfigService, MongoProductRepository, DrizzleProductRepository],
   }
   ```
   Lo stesso pattern è usato in `CustomerModule` (Nodemailer vs Console) e in `DrizzleProvider` / `MongoProvider` (con `useFactory: async` perché la connessione al DB è asincrona!).

> Approfondimento: [NestJS Docs — Custom Providers](https://docs.nestjs.com/fundamentals/custom-providers)

---

## 4. Controllers, Pipes e DTO (`*/presentation/`)

I controller in Clean Shop sono volutamente "magri": leggono la richiesta HTTP e la inoltrano ai bus CQRS.

* **Routing**: `@Controller('orders')` + `@Post()`, `@Get(':id')`, `@Patch(':id/ship')`, `@Delete(':id')`.
* **Estrazione parametri**:
  * `@Body() dto: PlaceOrderDto` — corpo JSON validato da `ValidationPipe` + `class-validator` (`@IsEmail()`, `@IsUUID()`, `@ValidateNested()`).
  * `@Param('id', new ParseUUIDPipe()) id: string` — `ParseUUIDPipe` rifiuta subito con `400` gli ID che non sono UUID validi.
  * `@Query('customerId')` — legge parametri dalla querystring (`?customerId=...`).
  * `@RawBody()` e `@Headers('stripe-signature')` — usati in `PaymentController.handleWebhook()`.

> Approfondimento: [NestJS Docs — Controllers](https://docs.nestjs.com/controllers) · [Pipes & Validation](https://docs.nestjs.com/techniques/validation)

---

## 5. Exception Filters (`@Catch`)

Un Exception Filter intercetta un tipo specifico di errore prima che arrivi al client HTTP:
* `DomainExceptionFilter` (`@Catch(DomainException)`) → risponde sempre `400 Bad Request`.
* `ApplicationExceptionFilter` (`@Catch(ApplicationException)`) → mappa `exception.code` su `400`, `404` o `409`.

**Perché è comodo**: né gli handler né le entità devono importare `NotFoundException` o `BadRequestException` da `@nestjs/common`.

> Approfondimento: [NestJS Docs — Exception Filters](https://docs.nestjs.com/exception-filters)

---

## 6. Il pacchetto `@nestjs/cqrs` (+ un pizzico di RxJS)

Registrato globalmente in `AppModule` tramite `CqrsModule.forRoot()`, fornisce 4 meccanismi:

| Meccanismo | Decoratore / Classe | Dove lo vedi nel repo |
| :--- | :--- | :--- |
| **Command** (scrittura) | `@CommandHandler(PlaceOrderCommand)` + `commandBus.execute(...)` | [`src/order/application/use-cases/place-order/`](../../src/order/application/use-cases/place-order) |
| **Query** (lettura) | `@QueryHandler(GetOrderQuery)` + `queryBus.execute(...)` | [`src/order/application/queries/handlers/get-order.handler.ts`](../../src/order/application/queries/handlers/get-order.handler.ts) |
| **Domain Event** | `EventPublisher.mergeObjectContext(agg)` + `agg.commit()` → `@EventsHandler(OrderPlacedEvent)` | [`place-order.handler.ts`](../../src/order/application/use-cases/place-order/place-order.handler.ts) → [`order-placed.handler.ts`](../../src/order/application/events/order-placed.handler.ts) |
| **Saga** (evento → comando) | `@Saga()` con stream RxJS `events$.pipe(ofType(...), map(...))` | [`src/order/application/sagas/order-fulfillment.saga.ts`](../../src/order/application/sagas/order-fulfillment.saga.ts) |

### Come leggere la Saga in 3 righe (RxJS minimo)
📄 Apri il file: [`src/order/application/sagas/order-fulfillment.saga.ts`](../../src/order/application/sagas/order-fulfillment.saga.ts)

```ts
// src/order/application/sagas/order-fulfillment.saga.ts
@Saga()
paymentCompleted = (events$: Observable<any>): Observable<ICommand> => {
  return events$.pipe(
    ofType(PaymentCompletedEvent),                 // 1. Filtra solo questo evento dallo stream globale
    map((event) => new ConfirmOrderCommand(event.orderId)), // 2. Trasforma l'evento in un Command
  );
};
```
NestJS esegue automaticamente su `CommandBus` qualsiasi `ICommand` emesso dall'`Observable` restituito da `@Saga()`.

> Approfondimento: [NestJS Docs — CQRS Recipe](https://docs.nestjs.com/recipes/cqrs) · [RxJS — Observable & Operators](https://rxjs.dev/guide/operators)

---

## 7. Configurazione (`@nestjs/config`)

`ConfigModule.forRoot({ isGlobal: true })` legge le variabili d'ambiente (e l'eventuale file `.env`) e rende disponibile `ConfigService`:
* `configService.get<string>('DATABASE')` — legge una variabile opzionale (può tornare `undefined` o un valore di default).
* `configService.getOrThrow<string>('...')` — lancia un errore immediato se la variabile manca.

> Approfondimento: [NestJS Docs — Configuration](https://docs.nestjs.com/techniques/configuration)

---

> Prossima scheda: [`03-ddd-essentials.md`](./03-ddd-essentials.md) — i concetti chiave di Domain-Driven Design applicati al codice.

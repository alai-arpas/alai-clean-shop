# 01 — TypeScript Essenziale per Capire Clean Shop

**Navigazione:** [Indice](../README.md) · [C4-1 Context](../c4-1-context.md) · [C4-2 Container](../c4-2-container.md) · [C4-3 Components](../c4-3-components.md) · [C4-4 Code](../c4-4-code-and-domain.md) · [Flussi & ADR](../flows-and-adr.md) · [Guida Studio](../study-guide.md) · **01 TS** · [02 NestJS](./02-nestjs-essentials.md) · [03 DDD](./03-ddd-essentials.md) · [04 Clean Arch](./04-clean-architecture-essentials.md) · [05 Mappa & Lab](./05-mappa-concetti-e-laboratorio.md) · [06 Angular](./06-angular-ddd-essentials.md)

Non serve conoscere tutto TypeScript per leggere questo repository. Questa scheda copre **solo** le caratteristiche del linguaggio effettivamente usate in `src/`, spiegando **dove le trovi** e **perché servono**.

---

## 1. Modificatori di accesso e `readonly`

In TypeScript le classi supportano `public` (default), `private` (accessibile solo dentro la classe) e `protected` (accessibile anche dalle sottoclassi). `readonly` impedisce di riassegnare una proprietà dopo il costruttore.

* **Dove lo vedi**: [`src/order/domain/entities/order.entity.ts`](../../src/order/domain/entities/order.entity.ts), [`src/shared/domain/entity.ts`](../../src/shared/domain/entity.ts)
* **Scorciatoia usata ovunque (Parameter Properties)**: scrivere `private readonly` direttamente nei parametri del costruttore dichiara e inizializza la proprietà in una riga sola:
  📄 Apri il file: [`src/shared/domain/value-objects/money.vo.ts`](../../src/shared/domain/value-objects/money.vo.ts)

  ```ts
  // src/shared/domain/value-objects/money.vo.ts
  private constructor(
    private readonly amount: number,
    private readonly currency: string,
  ) {}
  ```
* **Perché qui**: protegge lo stato interno degli aggregati. Nessuno fuori da `Order` può scrivere `order._status = ...`; deve passare da `order.confirm()`.

> Approfondimento: [TypeScript Handbook — Classes & Member Visibility](https://www.typescriptlang.org/docs/handbook/2/classes.html#member-visibility)

---

## 2. `private constructor` + Metodi `static` (Factory)

Quando un costruttore è `private`, non puoi scrivere `new Email(...)` dall'esterno. Devi chiamare un metodo `static` sulla classe (`Email.create(...)`).

* **Dove lo vedi**: `Email` ([`src/customers/domain/value-objects/email.vo.ts`](../../src/customers/domain/value-objects/email.vo.ts)), `Money` ([`src/shared/domain/value-objects/money.vo.ts`](../../src/shared/domain/value-objects/money.vo.ts)), `Order` (`Order.place(...)` e `Order.reconstitute(...)`).
* **Perché qui**: garantisce che non possa mai esistere in memoria un oggetto invalido e permette di avere più modi "parlanti" per costruire la stessa classe (creazione di business vs caricamento da DB).

---

## 3. `interface`, `type`, `enum` e Union Types

* **`interface`**: definisce la "forma" di un oggetto o un contratto che una classe deve rispettare con `implements` (es. `DrizzleOrderRepository implements OrderRepositoryPort`).
* **Union Type (`|`)**: un valore può appartenere a un insieme chiuso di scelte:
  📄 Apri il file: [`src/order/domain/value-objects/order-status.vo.ts`](../../src/order/domain/value-objects/order-status.vo.ts)

  ```ts
  // src/order/domain/value-objects/order-status.vo.ts
  export type OrderStatusValue = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
  ```
  Usato anche per valori nullabili (`trackingNumber: string | null`) grazie a `"strictNullChecks": true` in [`tsconfig.json`](../../tsconfig.json).
* **`enum`**: usato per insiemi nominati di costanti (es. `PaymentStatusValue` in [`payment-status.vo.ts`](../../src/payment/domain/value-objects/payment-status.vo.ts) e `ApplicationExceptionCode` in [`application.exception.ts`](../../src/shared/domain/exceptions/application.exception.ts)).

> Approfondimento: [TypeScript Handbook — Everyday Types](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html)

---

## 4. `Record<K, V>` e `ReadonlyArray<T>` (Utility Types)

* **`Record<Chiave, Valore>`**: descrive un oggetto dizionario dove **tutte** le chiavi del tipo `K` devono essere presenti.
  * **Dove lo vedi**:
    * `OrderStatus.VALID_TRANSITIONS: Record<OrderStatusValue, OrderStatusValue[]>` ([`order-status.vo.ts`](../../src/order/domain/value-objects/order-status.vo.ts))
    * `CODE_TO_HTTP: Record<ApplicationExceptionCode, HttpStatus>` ([`application-exception.filter.ts`](../../src/shared/infrastructure/filters/application-exception.filter.ts))
  * **Perché qui**: se aggiungi un nuovo stato ordine e dimentichi di definirne le transizioni, TypeScript ti avvisa subito con un errore di compilazione.
* **`ReadonlyArray<T>`**: un array da cui puoi leggere/iterare, ma su cui non puoi chiamare `.push()` o `.splice()`.
  * **Dove lo vedi**: `get items(): ReadonlyArray<OrderItem>` in [`order.entity.ts`](../../src/order/domain/entities/order.entity.ts).

> Approfondimento: [TypeScript Handbook — Utility Types](https://www.typescriptlang.org/docs/handbook/utility-types.html)

---

## 5. Generics (`<T>`) e Vincoli (`extends`)

I Generics permettono di scrivere classi o interfacce riutilizzabili per tipi diversi senza perdere il controllo dei tipi.

* **Dove lo vedi**:
  * `export abstract class Entity<T extends UniqueId = UniqueId>` ([`src/shared/domain/entity.ts`](../../src/shared/domain/entity.ts)): `T` deve essere almeno un `UniqueId` (vincolo `extends`) e se non lo specifichi vale `UniqueId` (valore di default `=`).
  * `implements ICommandHandler<ConfirmOrderCommand, void>` ([`confirm-order.handler.ts`](../../src/order/application/use-cases/confirm-order/confirm-order.handler.ts)): primo parametro = tipo del comando in ingresso, secondo = tipo restituito da `execute()`.
  * `this.commandBus.execute<PlaceOrderCommand, void>(...)` ([`order.controller.ts`](../../src/order/presentation/order.controller.ts)): specifica esplicitamente comando e ritorno.

> Approfondimento: [TypeScript Handbook — Generics](https://www.typescriptlang.org/docs/handbook/2/generics.html)

---

## 6. `Symbol` e perché le `interface` spariscono a runtime

TypeScript viene compilato in JavaScript. Durante la compilazione tutte le `interface` e i `type` vengono **cancellati** (*type erasure*).

* **Il problema**: NestJS fa Dependency Injection **a runtime** in JavaScript, quindi non può scrivere `@Inject(OrderRepositoryPort)` usando un'interfaccia.
* **La soluzione nel repo**: in ogni file `*.port.ts` trovi **due** export:
  📄 Apri il file: [`src/order/application/ports/order.repository.port.ts`](../../src/order/application/ports/order.repository.port.ts)

  ```ts
  // src/order/application/ports/order.repository.port.ts
  export const ORDER_REPOSITORY = Symbol('ORDER_REPOSITORY'); // esiste a runtime (chiave DI)
  export interface OrderRepositoryPort { ... }                // esiste a compile-time (tipo)
  ```
  Così nei costruttori vedi sempre la coppia:
  ```ts
  @Inject(ORDER_REPOSITORY)
  private readonly orderRepository: OrderRepositoryPort
  ```

> Approfondimento: [MDN — JavaScript Symbol](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Symbol)

---

## 7. `typeof` per inferire tipi dallo schema Drizzle

* **Dove lo vedi**: [`src/order/infrastructure/adapters/drizzle-order.repository.ts`](../../src/order/infrastructure/adapters/drizzle-order.repository.ts) (`typeof orders.$inferSelect`).
* **Cosa fa**: `orders` è un valore JavaScript (la definizione della tabella Drizzle); `typeof orders.$inferSelect` chiede a TypeScript di ricavare automaticamente il tipo di una riga restituita da una `SELECT` su quella tabella.

> Approfondimento: [TypeScript Handbook — Typeof Type Operator](https://www.typescriptlang.org/docs/handbook/2/typeof-types.html)

---

## 8. `async` / `await` e `Promise<T>`

Tutte le operazioni verso DB, Stripe, SMTP e `CommandBus`/`QueryBus` sono asincrone e restituiscono una `Promise<T>`.
* `async execute(...): Promise<void>` significa: la funzione è asincrona e non restituisce dati (`void`).
* `await` sospende l'esecuzione della funzione finché la `Promise` non si risolve (o lancia un'eccezione catturata poi dai filtri globali di NestJS).

> Approfondimento: [MDN — async function](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function)

---

## 9. Decoratori (`@...`) e [`tsconfig.json`](../../tsconfig.json)

Funzioni applicate a classi, metodi o parametri (es. `@Controller('orders')`, `@Injectable()`, `@IsEmail()`, `@CommandHandler(...)`).
* In [`tsconfig.json`](../../tsconfig.json) del progetto trovi `"experimentalDecorators": true` e `"emitDecoratorMetadata": true`: sono le due opzioni che permettono a NestJS e `class-validator` di leggere i metadati dei tipi a runtime (tramite `reflect-metadata`).

> Approfondimento: [TypeScript Handbook — Decorators](https://www.typescriptlang.org/docs/handbook/decorators.html)

---

> Prossima scheda: [`02-nestjs-essentials.md`](./02-nestjs-essentials.md) — i meccanismi di NestJS usati in Clean Shop.

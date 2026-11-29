# C4 Livello 4 — Code Level & DDD Building Blocks

**Navigazione:** [Indice](./README.md) · [C4-1 Context](./c4-1-context.md) · [C4-2 Container](./c4-2-container.md) · [C4-3 Components](./c4-3-components.md) · **C4-4 Code** · [Flussi & ADR](./flows-and-adr.md) · [Guida Studio](./study-guide.md) · [01 TS](./study/01-typescript-essentials.md) · [02 NestJS](./study/02-nestjs-essentials.md) · [03 DDD](./study/03-ddd-essentials.md) · [04 Clean Arch](./study/04-clean-architecture-essentials.md) · [05 Mappa & Lab](./study/05-mappa-concetti-e-laboratorio.md) · [06 Angular](./study/06-angular-ddd-essentials.md)

Il **Livello 4 (Code)** entra nei dettagli del modello di dominio, delle relazioni tra classi, delle macchine a stati finiti e dei pattern implementativi che proteggono gli invarianti di business.

---

## 1. Class Diagram del Modello di Dominio

```mermaid
classDiagram
    direction TB

    class AggregateRoot {
        <<abstract>>
        +apply(event)
        +commit()
        +getUncommittedEvents()
    }

    class Entity~T~ {
        <<abstract>>
        #id: T
        +getId() T
        +equals(other: Entity~T~) boolean
    }

    class UniqueId {
        <<ValueObject>>
        -value: string
        +getValue() string
        +equals(other: UniqueId) boolean
        +toString() string
    }

    class Money {
        <<ValueObject>>
        -amount: number
        -currency: string
        +create(amount, currency)$ Money
        +zero(currency)$ Money
        +fromCents(cents, currency)$ Money
        +add(other: Money) Money
        +subtract(other: Money) Money
        +multiply(factor: number) Money
        +isGreaterThan(other: Money) boolean
        +toCents() number
    }

    class Order {
        <<AggregateRoot>>
        -_id: OrderId
        -_customerId: string
        -_status: OrderStatus
        -_items: OrderItem[]
        -_shippingAddress: ShippingAddress
        -_trackingNumber: string | null
        -_notes: string | null
        +place(customerId, items, shippingAddress)$ Order
        +reconstitute(props)$ Order
        +confirm() void
        +ship(trackingNumber: string) void
        +deliver() void
        +cancel(reason: string) void
        +getSubtotal() Money
        +getTotal() Money
        +getItemCount() number
    }

    class OrderItem {
        <<Entity>>
        -_productId: string
        -_productName: string
        -_unitPrice: Money
        -_quantity: number
        -_discount: Money | null
        +create(productId, productName, unitPrice, quantity, discount)$ OrderItem
        +reconstitute(props)$ OrderItem
        +applyDiscount(discount: Money) void
        +removeDiscount() void
        +updateQuantity(quantity: number) void
        +getSubtotal() Money
        +getEffectiveUnitPrice() Money
    }

    class OrderStatus {
        <<ValueObject / FSM>>
        -value: OrderStatusValue
        +pending()$ OrderStatus
        +fromString(value)$ OrderStatus
        +confirm() OrderStatus
        +ship() OrderStatus
        +deliver() OrderStatus
        +cancel() OrderStatus
        +canConfirm() boolean
        +canShip() boolean
        +canDeliver() boolean
        +canCancel() boolean
    }

    class ShippingAddress {
        <<ValueObject>>
        +street: string
        +city: string
        +state: string
        +zipCode: string
        +country: string
        +create(props)$ ShippingAddress
    }

    class Payment {
        <<AggregateRoot>>
        -_id: PaymentId
        -_orderId: string
        -_amount: Money
        -_status: PaymentStatus
        -_gatewayTransactionId: string | null
        +initiate(orderId, amount)$ Payment
        +reconstitute(props)$ Payment
        +startCheckout() void
        +complete(gatewayTransactionId: string) void
        +isSucceeded() boolean
    }

    class PaymentStatus {
        <<ValueObject / FSM>>
        -value: PaymentStatusValue
        +pending()$ PaymentStatus
        +processing()$ PaymentStatus
        +succeeded()$ PaymentStatus
        +transitionToSucceeded() PaymentStatus
        +isProcessing() boolean
        +isSucceeded() boolean
    }

    class Customer {
        <<AggregateRoot>>
        -_id: CustomerId
        -_email: Email
        -_firstName: string
        -_lastName: string
        -_isActive: boolean
        -_phone: string | null
        +register(email, firstName, lastName, phone)$ Customer
        +reconstitute(props)$ Customer
        +getFullName() string
    }

    class Product {
        <<AggregateRoot>>
        -_id: ProductId
        -_name: string
        -_description: string
        -_sku: Sku
        -_price: Money
        -_stock: number
        -_isActive: boolean
        -_lowStockThreshold: number
        +create(name, desc, sku, price, currency, stock)$ Product
        +reconstitute(props)$ Product
    }

    AggregateRoot <|-- Order
    AggregateRoot <|-- Payment
    AggregateRoot <|-- Customer
    AggregateRoot <|-- Product
    Entity <|-- OrderItem

    Order "1" *-- "1..*" OrderItem : owns
    Order "1" *-- "1" OrderStatus
    Order "1" *-- "1" ShippingAddress
    OrderItem --> Money : unitPrice & discount
    Payment "1" *-- "1" PaymentStatus
    Payment --> Money : amount
    Product --> Money : price
    Entity --> UniqueId
```

---

## 2. Macchine a Stati Finiti (State Machines nel Dominio)

Una delle scelte architetturali migliori del repository è spostare le transizioni di stato **dentro Value Objects immutabili** (`OrderStatus` e `PaymentStatus`), anziché disseminare `if (order.status === 'pending')` nei controller o nei service.

### `OrderStatus` ([`src/order/domain/value-objects/order-status.vo.ts`](../src/order/domain/value-objects/order-status.vo.ts))

```mermaid
stateDiagram-v2
    [*] --> pending : Order.place()
    pending --> confirmed : order.confirm()
    pending --> cancelled : order.cancel(reason)
    confirmed --> shipped : order.ship(trackingNumber)
    confirmed --> cancelled : order.cancel(reason)
    shipped --> delivered : order.deliver()
    delivered --> [*]
    cancelled --> [*]
```

* Ogni transizione non presente in `VALID_TRANSITIONS` solleva una `DomainException`:
  `Invalid order status transition: cannot transition from <current> to <target>`.
* `delivered` e `cancelled` sono **stati terminali**: nessun metodo può più alterare lo stato.
* Lo stato è **immutabile**: `this._status.confirm()` restituisce una **nuova istanza** `new OrderStatus('confirmed')`.

### `PaymentStatus` ([`src/payment/domain/value-objects/payment-status.vo.ts`](../src/payment/domain/value-objects/payment-status.vo.ts))

```mermaid
stateDiagram-v2
    [*] --> pending : Payment.initiate()
    pending --> processing : payment.startCheckout()
    processing --> processing : payment.startCheckout() [retry]
    processing --> succeeded : payment.complete(txId)
    succeeded --> [*]
```

* `startCheckout()` permette di riavviare un checkout se il pagamento è `pending` o `processing` (es. utente che chiude la pagina Stripe e riprova), ma blocca con `DomainException` se il pagamento è già `succeeded`.
* `transitionToSucceeded()` accetta la transizione **solo** da `processing`.

---

## 3. Pattern Chiave del Codice e il *Perché*

### A. Costruttore `private` + Factory Semantiche vs `reconstitute()`
Tutti gli aggregati (`Order`, `Payment`, `Customer`, `Product`) e le entità figlie (`OrderItem`) hanno `private constructor(props)`:
* **Creazione di business (`Order.place`, `Customer.register`, `Payment.initiate`, `Product.create`)**:
  * Genera un nuovo UUID (`OrderId`, `CustomerId`, ecc.).
  * Impone gli invarianti iniziali (es. almeno 1 item nell'ordine, `amount > 0`, `stock >= 0`, `name.length >= 2`).
  * Imposta lo stato iniziale (`OrderStatus.pending()`, `PaymentStatus.pending()`).
  * Accoda il Domain Event iniziale tramite `apply(...)` (es. `OrderPlacedEvent`, `CustomerRegisteredEvent`).
* **Idratazione dal database (`reconstitute(props)`)**:
  * Usata esclusivamente nei metodi statici `toDomain(...)` dei Repository Adapter.
  * Ricostruisce l'oggetto in memoria **senza** generare nuovi ID e **senza** emettere nuovamente Domain Event di creazione.

### B. `EventPublisher.mergeObjectContext()` e pubblicazione differita (`commit()`)
Il ciclo di vita degli eventi in ogni Command Handler segue sempre questa sequenza rigorosa:
```text
1. Creazione o caricamento aggregato (Order.place(...) / orderRepository.findById(...))
2. const tracked = this.eventPublisher.mergeObjectContext(aggregate);
3. Invocazione del metodo di dominio (tracked.confirm()) → chiama this.apply(event) in memoria
4. Persistenza su DB (await this.orderRepository.save(tracked))
5. tracked.commit() → pubblica gli eventi sull'EventBus SOLO dopo che il DB ha confermato il salvataggio
```
* **Perché**: se `save()` fallisce (es. vincolo di unicità o DB down), `commit()` non viene mai eseguito e **nessun evento fantasma** (es. email di conferma o avanzamento Saga) viene spedito.

### C. Gestione Errori Multi-Livello (Agnosticismo HTTP del Core)

| Tipo Eccezione | Dove viene lanciata | Significato | Filtro Globale ([`src/main.ts`](../src/main.ts)) | HTTP Status |
| :--- | :--- | :--- | :--- | :--- |
| Errori `class-validator` / `ParseUUIDPipe` | Presentation (DTO / Param) | Errore **sintattico** (campo mancante, tipo errato, UUID malformato) | `ValidationPipe` (`whitelist: true`) | `400 Bad Request` |
| `DomainException` | Domain (Entity / Value Object) | Violazione di una **regola di business / invariante** (es. transizione stato illecita, importo negativo, sconto eccessivo) | `DomainExceptionFilter` | `400 Bad Request` |
| `ApplicationException` | Application (Command / Query Handler) | Errore di **orchestrazione / caso d'uso** tipizzato con `ApplicationExceptionCode` | `ApplicationExceptionFilter` | `VALIDATION_ERROR` → `400`<br>`NOT_FOUND` → `404`<br>`CONFLICT` → `409` |

### D. Persistence Ignorance e Salvataggio Atomico dell'Aggregato
In `DrizzleOrderRepository.save(order)`:
1. `toOrderPersistence(order)` appiattisce `ShippingAddress` in colonne (`shipping_street`, `shipping_city`, ...) e converte `Money` in `toCents()`.
2. All'interno di `this.db.transaction(async (tx) => ...)`:
   * Esegue upsert su `orders`.
   * Esegue upsert su ciascun `order_items`.
   * Elimina eventuali `order_items` rimossi dall'aggregato (`notInArray(orderItems.id, currentItemIds)`).
3. In questo modo il confine transazionale del database coincide esattamente con il confine dell'**Aggregate Root** `Order`.

---

> Prossimo documento: [`flows-and-adr.md`](./flows-and-adr.md) — i Sequence Diagram end-to-end dei flussi critici e l'analisi architetturale (ADR & Trade-off).

import { Injectable, computed, inject, signal } from '@angular/core';
import { Product } from '../../../product/domain/product.entity';
import { ToastStore } from '../../../shared/application/toast.store';
import { Money } from '../../../shared/domain/money.vo';

export interface CartLine {
  readonly product: Product;
  readonly quantity: number;
  readonly discount: number;
}

@Injectable({ providedIn: 'root' })
export class CartFacade {
  private readonly toast = inject(ToastStore);

  private readonly _lines = signal<CartLine[]>([]);
  private readonly _isOpen = signal(false);

  readonly lines = this._lines.asReadonly();
  readonly isOpen = this._isOpen.asReadonly();

  readonly itemCount = computed(() =>
    this._lines().reduce((sum, line) => sum + line.quantity, 0),
  );

  readonly isEmpty = computed(() => this._lines().length === 0);

  readonly subtotal = computed(() => {
    const lines = this._lines();
    if (!lines.length) return Money.zero('EUR');
    const currency = lines[0].product.price.getCurrency();
    return lines.reduce(
      (acc, line) => acc.add(line.product.price.multiply(line.quantity)),
      Money.zero(currency),
    );
  });

  readonly totalDiscount = computed(() => {
    const lines = this._lines();
    if (!lines.length) return Money.zero('EUR');
    const currency = lines[0].product.price.getCurrency();
    return lines.reduce(
      (acc, line) => acc.add(Money.create(Math.max(0, line.discount), currency)),
      Money.zero(currency),
    );
  });

  readonly total = computed(() => {
    const sub = this.subtotal();
    const disc = this.totalDiscount();
    if (disc.getAmountInCents() >= sub.getAmountInCents()) {
      return Money.zero(sub.getCurrency());
    }
    return sub.subtract(disc);
  });

  open(): void {
    this._isOpen.set(true);
  }

  close(): void {
    this._isOpen.set(false);
  }

  toggle(): void {
    this._isOpen.update((v) => !v);
  }

  addProduct(product: Product): void {
    if (!product.canPurchase(1)) {
      this.toast.show('error', 'Non disponibile', `${product.name} non è acquistabile al momento`);
      return;
    }

    const existing = this._lines().find((l) => l.product.id === product.id);
    if (existing) {
      if (existing.quantity + 1 > product.stock) {
        this.toast.show(
          'error',
          'Stock massimo raggiunto',
          `Solo ${product.stock} unità disponibili per ${product.name}`,
        );
        return;
      }
      this._lines.update((lines) =>
        lines.map((l) =>
          l.product.id === product.id ? { ...l, quantity: l.quantity + 1 } : l,
        ),
      );
    } else {
      this._lines.update((lines) => [...lines, { product, quantity: 1, discount: 0 }]);
    }

    this.toast.show('success', 'Aggiunto al carrello', product.name);
  }

  updateQuantity(productId: string, delta: number): void {
    this._lines.update((lines) =>
      lines
        .map((line) => {
          if (line.product.id !== productId) return line;
          const nextQty = line.quantity + delta;
          if (nextQty <= 0) return null;
          const clampedQty = Math.min(nextQty, Math.max(1, line.product.stock));
          return { ...line, quantity: clampedQty };
        })
        .filter((line): line is CartLine => line !== null),
    );
  }

  setDiscount(productId: string, discount: number): void {
    const safeDiscount = Number.isFinite(discount) && discount >= 0 ? discount : 0;
    this._lines.update((lines) =>
      lines.map((line) => {
        if (line.product.id !== productId) return line;
        const maxDiscount = line.product.price.multiply(line.quantity).getAmount();
        return { ...line, discount: Math.min(safeDiscount, maxDiscount) };
      }),
    );
  }

  removeLine(productId: string): void {
    this._lines.update((lines) => lines.filter((l) => l.product.id !== productId));
  }

  clear(): void {
    this._lines.set([]);
  }
}

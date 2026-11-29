import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CustomerFacade } from '../../customer/application/facades/customer.facade';
import { CartFacade } from '../application/facades/cart.facade';
import { OrderFacade } from '../application/facades/order.facade';

@Component({
  selector: 'app-cart-drawer',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (cart.isOpen()) {
      <div
        class="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]"
        (click)="cart.close()"
      >
        <aside
          role="dialog"
          aria-modal="true"
          aria-labelledby="cart-drawer-title"
          class="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl"
          (click)="$event.stopPropagation()"
        >
          <div class="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <h2 id="cart-drawer-title" class="font-display text-lg font-bold text-slate-900">
                Carrello e Checkout
              </h2>
              <p class="text-xs text-slate-500 tabular-nums">
                {{ cart.itemCount() }} articoli selezionati
              </p>
            </div>
            <button
              type="button"
              (click)="cart.close()"
              aria-label="Chiudi carrello"
              class="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              ✕
            </button>
          </div>

          <div class="flex-1 overflow-y-auto px-6 py-5 space-y-6">
            @if (cart.isEmpty()) {
              <div class="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center">
                <p class="font-display text-sm font-semibold text-slate-900">Il carrello è vuoto</p>
                <p class="mt-1 text-xs text-slate-600">
                  Aggiungi uno o più prodotti dal Catalogo per creare un ordine.
                </p>
              </div>
            } @else {
              <ul class="divide-y divide-slate-200 border-b border-slate-200 pb-4">
                @for (line of cart.lines(); track line.product.id) {
                  <li class="py-3.5 first:pt-0">
                    <div class="flex items-start justify-between gap-3">
                      <div class="min-w-0">
                        <p class="font-medium text-sm text-slate-900 truncate">{{ line.product.name }}</p>
                        <p class="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                          {{ line.product.sku }} · {{ line.product.price.format() }} cad.
                        </p>
                      </div>
                      <button
                        type="button"
                        (click)="cart.removeLine(line.product.id)"
                        [attr.aria-label]="'Rimuovi ' + line.product.name + ' dal carrello'"
                        class="text-xs text-slate-400 hover:text-rose-700 cursor-pointer"
                      >
                        Rimuovi
                      </button>
                    </div>

                    <div class="mt-3 flex items-center justify-between gap-3">
                      <div class="inline-flex items-center rounded-lg border border-slate-200">
                        <button
                          type="button"
                          (click)="cart.updateQuantity(line.product.id, -1)"
                          [attr.aria-label]="'Diminuisci quantità ' + line.product.name"
                          class="px-2.5 py-1 text-sm text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          −
                        </button>
                        <span class="px-2.5 py-1 text-xs font-semibold text-slate-900 tabular-nums">
                          {{ line.quantity }}
                        </span>
                        <button
                          type="button"
                          (click)="cart.updateQuantity(line.product.id, 1)"
                          [attr.aria-label]="'Aumenta quantità ' + line.product.name"
                          class="px-2.5 py-1 text-sm text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          +
                        </button>
                      </div>

                      <div class="flex items-center gap-2">
                        <label [for]="'disc-' + line.product.id" class="text-xs text-slate-500">Sconto</label>
                        <input
                          [id]="'disc-' + line.product.id"
                          type="number"
                          min="0"
                          step="0.5"
                          [ngModel]="line.discount"
                          (ngModelChange)="cart.setDiscount(line.product.id, +$event)"
                          class="w-16 rounded-md border border-slate-200 px-2 py-1 text-right text-xs tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none"
                        />
                      </div>

                      <span class="text-sm font-semibold text-slate-900 tabular-nums">
                        {{ line.product.price.multiply(line.quantity).format() }}
                      </span>
                    </div>
                  </li>
                }
              </ul>

              <div class="space-y-1.5 text-sm">
                <div class="flex justify-between text-slate-600">
                  <span>Subtotale</span>
                  <span class="tabular-nums">{{ cart.subtotal().format() }}</span>
                </div>
                @if (cart.totalDiscount().getAmountInCents() > 0) {
                  <div class="flex justify-between text-emerald-700">
                    <span>Sconto applicato</span>
                    <span class="tabular-nums">−{{ cart.totalDiscount().format() }}</span>
                  </div>
                }
                <div class="flex justify-between border-t border-slate-200 pt-2 font-display text-base font-bold text-slate-900">
                  <span>Totale Ordine</span>
                  <span class="tabular-nums">{{ cart.total().format() }}</span>
                </div>
              </div>

              <form id="checkout-form" (ngSubmit)="submitOrder()" class="space-y-3.5 border-t border-slate-200 pt-5">
                <h3 class="font-display text-sm font-semibold text-slate-900">Dati Spedizione e Cliente</h3>

                @if (checkoutError()) {
                  <div role="alert" class="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                    {{ checkoutError() }}
                  </div>
                }

                <div>
                  <label for="checkout-customer" class="block text-xs font-medium text-slate-700">Cliente</label>
                  <select
                    id="checkout-customer"
                    name="customerId"
                    required
                    [(ngModel)]="shipping.customerId"
                    class="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="">Seleziona un cliente...</option>
                    @for (customer of customerFacade.customers(); track customer.id) {
                      <option [value]="customer.id">
                        {{ customer.fullName }} ({{ customer.email }})
                      </option>
                    }
                  </select>
                </div>

                <div>
                  <label for="checkout-street" class="block text-xs font-medium text-slate-700">Indirizzo (Via e civico)</label>
                  <input
                    id="checkout-street"
                    name="street"
                    type="text"
                    required
                    [(ngModel)]="shipping.street"
                    placeholder="Via Roma 10"
                    class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>

                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label for="checkout-city" class="block text-xs font-medium text-slate-700">Città</label>
                    <input
                      id="checkout-city"
                      name="city"
                      type="text"
                      required
                      [(ngModel)]="shipping.city"
                      placeholder="Milano"
                      class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label for="checkout-state" class="block text-xs font-medium text-slate-700">Provincia</label>
                    <input
                      id="checkout-state"
                      name="state"
                      type="text"
                      required
                      [(ngModel)]="shipping.state"
                      placeholder="MI"
                      class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label for="checkout-zip" class="block text-xs font-medium text-slate-700">CAP</label>
                    <input
                      id="checkout-zip"
                      name="zipCode"
                      type="text"
                      required
                      [(ngModel)]="shipping.zipCode"
                      placeholder="20121"
                      class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label for="checkout-country" class="block text-xs font-medium text-slate-700">Paese (ISO-2)</label>
                    <input
                      id="checkout-country"
                      name="country"
                      type="text"
                      maxlength="2"
                      required
                      [(ngModel)]="shipping.country"
                      placeholder="IT"
                      class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm uppercase text-slate-900 focus:border-teal-600 focus:outline-none"
                    />
                  </div>
                </div>
              </form>
            }
          </div>

          @if (!cart.isEmpty()) {
            <div class="border-t border-slate-200 bg-slate-50 px-6 py-4">
              <button
                type="submit"
                form="checkout-form"
                [disabled]="orderFacade.submitting()"
                class="w-full rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
              >
                {{ orderFacade.submitting() ? 'Creazione ordine...' : 'Invia Ordine' }}
              </button>
            </div>
          }
        </aside>
      </div>
    }
  `,
})
export class CartDrawerComponent {
  readonly cart = inject(CartFacade);
  readonly customerFacade = inject(CustomerFacade);
  readonly orderFacade = inject(OrderFacade);
  private readonly router = inject(Router);

  readonly checkoutError = signal<string | null>(null);

  shipping = {
    customerId: '',
    street: 'Via Brera 28',
    city: 'Milano',
    state: 'MI',
    zipCode: '20121',
    country: 'IT',
  };

  constructor() {
    effect(() => {
      const customers = this.customerFacade.customers();
      if (!this.shipping.customerId && customers.length > 0) {
        this.shipping.customerId = customers[0].id;
      }
    });
  }

  async submitOrder(): Promise<void> {
    this.checkoutError.set(null);
    const created = await this.orderFacade.placeOrder({
      customerId: this.shipping.customerId,
      items: this.cart.lines().map((line) => ({
        productId: line.product.id,
        productName: line.product.name,
        unitPrice: line.product.price.getAmount(),
        currency: line.product.price.getCurrency(),
        quantity: line.quantity,
        discount: line.discount > 0 ? line.discount : undefined,
      })),
      shippingStreet: this.shipping.street,
      shippingCity: this.shipping.city,
      shippingState: this.shipping.state,
      shippingZipCode: this.shipping.zipCode,
      shippingCountry: this.shipping.country,
    });

    if (created) {
      this.cart.clear();
      this.cart.close();
      await this.router.navigateByUrl('/manage/orders');
    } else {
      this.checkoutError.set(this.orderFacade.error());
    }
  }
}

import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CartFacade } from '../../order/application/facades/cart.facade';
import { HttpTraceStore } from '../../shared/application/http-trace.store';
import { ProductFacade } from '../application/facades/product.facade';
import { Product } from '../domain/product.entity';

@Component({
  selector: 'app-catalog-page',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <section class="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 class="font-display text-3xl font-bold tracking-tight text-slate-900">
            Catalogo Prodotti
          </h1>
          <p class="mt-1.5 max-w-2xl text-sm text-slate-600">
            Storefront Angular DDD connesso al backend NestJS. Seleziona articoli per costruire un ordine o aggiungi nuovi prodotti al catalogo.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            (click)="traceStore.toggle()"
            class="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
          >
            HTTP Inspector ({{ traceStore.count() }})
          </button>
          <button
            type="button"
            (click)="openCreateModal()"
            class="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 cursor-pointer"
          >
            Nuovo Prodotto
          </button>
        </div>
      </section>

      <section
        aria-label="Filtri catalogo"
        class="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <div class="flex flex-1 flex-wrap items-center gap-3">
          <div class="relative w-full sm:max-w-sm">
            <label for="catalog-search" class="sr-only">Cerca prodotti per nome o SKU</label>
            <input
              id="catalog-search"
              type="search"
              [ngModel]="facade.searchQuery()"
              (ngModelChange)="facade.setSearchQuery($event)"
              placeholder="Cerca per nome, SKU o descrizione..."
              class="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
            />
          </div>

          <label class="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              [checked]="facade.onlyAvailable()"
              (change)="facade.setOnlyAvailable($any($event.target).checked)"
              class="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
            <span>Solo disponibili</span>
          </label>
        </div>

        <p class="text-sm text-slate-500 tabular-nums">
          {{ facade.filteredProducts().length }} mostrati · {{ facade.activeCount() }} attivi in catalogo
        </p>
      </section>

      @if (facade.error()) {
        <div role="alert" class="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {{ facade.error() }}
        </div>
      }

      @if (facade.loading()) {
        <div class="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          @for (item of [1, 2, 3]; track item) {
            <div class="h-96 rounded-xl border border-slate-200 bg-white p-4 animate-pulse">
              <div class="aspect-[4/3] w-full rounded-lg bg-slate-100"></div>
              <div class="mt-4 h-4 w-1/3 rounded bg-slate-100"></div>
              <div class="mt-2 h-5 w-2/3 rounded bg-slate-100"></div>
              <div class="mt-3 h-10 w-full rounded bg-slate-100"></div>
            </div>
          }
        </div>
      } @else if (facade.filteredProducts().length === 0) {
        <div class="mt-10 rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <p class="font-display text-base font-semibold text-slate-900">Nessun prodotto trovato</p>
          <p class="mt-1 text-sm text-slate-600">
            Modifica i filtri di ricerca o aggiungi un nuovo prodotto nel catalogo.
          </p>
        </div>
      } @else {
        <div class="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          @for (product of facade.filteredProducts(); track product.id) {
            <article class="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-shadow hover:shadow-md">
              <div class="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                @if (product.getImageUrl() && !failedImages().has(product.id)) {
                  <img
                    [src]="product.getImageUrl()!"
                    [alt]="product.name"
                    referrerPolicy="no-referrer"
                    (error)="markImageFailed(product.id)"
                    class="h-full w-full object-cover"
                  />
                } @else {
                  <div class="flex h-full w-full flex-col items-center justify-center gap-2 bg-slate-100 text-slate-400">
                    <svg
                      aria-hidden="true"
                      class="h-10 w-10"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.5"
                    >
                      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                      <line x1="12" y1="22.08" x2="12" y2="12" />
                    </svg>
                    <span class="font-mono text-xs text-slate-500">{{ product.sku }}</span>
                  </div>
                }
              </div>

              <div class="flex flex-1 flex-col p-5">
                <div class="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span class="font-mono">{{ product.sku }}</span>
                  <span
                    class="font-medium"
                    [class.text-emerald-700]="product.canPurchase(1) && !product.isLowStock()"
                    [class.text-amber-700]="product.isLowStock()"
                    [class.text-rose-700]="!product.canPurchase(1)"
                  >
                    {{ product.getStockLabel() }}
                  </span>
                </div>

                <h2 class="mt-2 font-display text-lg font-semibold text-slate-900">
                  {{ product.name }}
                </h2>
                <p class="mt-1.5 flex-1 text-sm leading-relaxed text-slate-600 line-clamp-2">
                  {{ product.description }}
                </p>

                <div class="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <span class="font-display text-lg font-bold text-slate-900 tabular-nums">
                    {{ product.price.format() }}
                  </span>

                  <div class="flex items-center gap-2">
                    <button
                      type="button"
                      (click)="facade.remove(product)"
                      [attr.aria-label]="'Elimina ' + product.name"
                      class="rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                    >
                      Elimina
                    </button>
                    <button
                      type="button"
                      [disabled]="!product.canPurchase(1)"
                      (click)="cart.addProduct(product)"
                      [attr.aria-label]="'Aggiungi ' + product.name + ' al carrello'"
                      class="rounded-lg bg-teal-700 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 cursor-pointer"
                    >
                      Aggiungi
                    </button>
                  </div>
                </div>
              </div>
            </article>
          }
        </div>
      }

      @if (showCreateModal()) {
        <div
          class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
          (click)="closeCreateModal()"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-product-title"
            class="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
            (click)="$event.stopPropagation()"
          >
            <div class="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 id="create-product-title" class="font-display text-lg font-bold text-slate-900">
                Nuovo Prodotto
              </h2>
              <button
                type="button"
                (click)="closeCreateModal()"
                aria-label="Chiudi modale prodotto"
                class="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form (ngSubmit)="submitProduct()" class="mt-4 space-y-4">
              @if (formError()) {
                <div role="alert" class="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  {{ formError() }}
                </div>
              }

              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div class="sm:col-span-2">
                  <label for="prod-name" class="block text-xs font-medium text-slate-700">Nome prodotto</label>
                  <input
                    id="prod-name"
                    name="name"
                    type="text"
                    required
                    [(ngModel)]="draft.name"
                    placeholder="es. Domain-Driven Design Distilled"
                    class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label for="prod-sku" class="block text-xs font-medium text-slate-700">SKU</label>
                  <input
                    id="prod-sku"
                    name="sku"
                    type="text"
                    required
                    [(ngModel)]="draft.sku"
                    placeholder="es. BOOK-002"
                    class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label for="prod-stock" class="block text-xs font-medium text-slate-700">Stock iniziale</label>
                  <input
                    id="prod-stock"
                    name="stock"
                    type="number"
                    min="0"
                    step="1"
                    required
                    [(ngModel)]="draft.stock"
                    class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label for="prod-price" class="block text-xs font-medium text-slate-700">Prezzo</label>
                  <input
                    id="prod-price"
                    name="price"
                    type="number"
                    min="0.01"
                    step="0.01"
                    required
                    [(ngModel)]="draft.price"
                    class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-teal-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label for="prod-currency" class="block text-xs font-medium text-slate-700">Valuta</label>
                  <select
                    id="prod-currency"
                    name="currency"
                    [(ngModel)]="draft.currency"
                    class="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="EUR">EUR</option>
                    <option value="USD">USD</option>
                    <option value="GBP">GBP</option>
                  </select>
                </div>

                <div class="sm:col-span-2">
                  <label for="prod-desc" class="block text-xs font-medium text-slate-700">Descrizione</label>
                  <textarea
                    id="prod-desc"
                    name="description"
                    rows="3"
                    required
                    [(ngModel)]="draft.description"
                    placeholder="Breve descrizione editoriale del prodotto..."
                    class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                  ></textarea>
                </div>
              </div>

              <div class="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  (click)="closeCreateModal()"
                  class="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  [disabled]="facade.submitting()"
                  class="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
                >
                  {{ facade.submitting() ? 'Salvataggio...' : 'Crea Prodotto' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
})
export class CatalogPageComponent {
  readonly facade = inject(ProductFacade);
  readonly cart = inject(CartFacade);
  readonly traceStore = inject(HttpTraceStore);

  readonly showCreateModal = signal(false);
  readonly formError = signal<string | null>(null);
  readonly failedImages = signal<Set<string>>(new Set());

  draft = {
    name: '',
    description: '',
    sku: '',
    price: 29.9,
    currency: 'EUR',
    stock: 10,
  };

  openCreateModal(): void {
    this.formError.set(null);
    this.showCreateModal.set(true);
  }

  closeCreateModal(): void {
    this.showCreateModal.set(false);
  }

  markImageFailed(productId: string): void {
    this.failedImages.update((prev) => {
      const next = new Set(prev);
      next.add(productId);
      return next;
    });
  }

  async submitProduct(): Promise<void> {
    this.formError.set(null);
    const ok = await this.facade.create({
      name: this.draft.name,
      description: this.draft.description,
      sku: this.draft.sku,
      price: Number(this.draft.price),
      currency: this.draft.currency,
      stock: Number(this.draft.stock),
    });

    if (ok) {
      this.draft = {
        name: '',
        description: '',
        sku: '',
        price: 29.9,
        currency: 'EUR',
        stock: 10,
      };
      this.showCreateModal.set(false);
    } else {
      this.formError.set(this.facade.error());
    }
  }
}

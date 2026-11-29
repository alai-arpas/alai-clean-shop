import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { CartFacade } from '../../order/application/facades/cart.facade';

@Component({
  selector: 'app-top-bar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div class="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <a
          routerLink="/shop"
          class="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          Clean Shop
        </a>

        <nav
          aria-label="Navigazione principale"
          class="flex items-center gap-1 sm:gap-2 overflow-x-auto"
        >
          <a
            routerLink="/shop"
            routerLinkActive="text-teal-700 bg-teal-50/70 font-semibold"
            [routerLinkActiveOptions]="{ exact: true }"
            class="whitespace-nowrap shrink-0 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            Catalogo
          </a>
          <a
            routerLink="/manage/orders"
            routerLinkActive="text-teal-700 bg-teal-50/70 font-semibold"
            class="whitespace-nowrap shrink-0 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            Ordini
          </a>
          <a
            routerLink="/manage/customers"
            routerLinkActive="text-teal-700 bg-teal-50/70 font-semibold"
            class="whitespace-nowrap shrink-0 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            Clienti
          </a>
          <a
            routerLink="/manage/events"
            routerLinkActive="text-teal-700 bg-teal-50/70 font-semibold"
            class="whitespace-nowrap shrink-0 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            Eventi
          </a>
          <a
            routerLink="/learn"
            routerLinkActive="text-teal-700 bg-teal-50/70 font-semibold"
            class="whitespace-nowrap shrink-0 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            Guida
          </a>
        </nav>

        <button
          type="button"
          (click)="cart.toggle()"
          class="whitespace-nowrap shrink-0 inline-flex items-center gap-2 rounded-lg bg-teal-700 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 cursor-pointer"
          [attr.aria-label]="'Apri carrello, ' + cart.itemCount() + ' articoli'"
        >
          <svg
            aria-hidden="true"
            class="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <circle cx="9" cy="21" r="1" />
            <circle cx="20" cy="21" r="1" />
            <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
          </svg>
          <span>Carrello</span>
          <span class="tabular-nums font-semibold">({{ cart.itemCount() }})</span>
        </button>
      </div>
    </header>
  `,
})
export class TopBarComponent {
  readonly cart = inject(CartFacade);
}

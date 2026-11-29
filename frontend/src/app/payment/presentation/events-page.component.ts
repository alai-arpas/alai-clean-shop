import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { HttpTraceStore } from '../../shared/application/http-trace.store';
import { PaymentEventsFacade } from '../application/facades/payment-events.facade';
import { PaymentStatus } from '../domain/payment.entity';

@Component({
  selector: 'app-events-page',
  standalone: true,
  imports: [DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <section class="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 class="font-display text-3xl font-bold tracking-tight text-slate-900">
            Eventi di Dominio e Pagamenti
          </h1>
          <p class="mt-1.5 max-w-2xl text-sm text-slate-600">
            Osserva il flusso Event-Driven del backend: ogni webhook Stripe mockato scatena <code class="font-mono text-xs">PaymentCompletedEvent</code> → <code class="font-mono text-xs">OrderFulfillmentSaga</code> → <code class="font-mono text-xs">OrderConfirmedEvent</code> → notifica persistita.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            (click)="facade.loadAll()"
            class="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Aggiorna Feed
          </button>
          <button
            type="button"
            (click)="traceStore.toggle()"
            class="rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800 cursor-pointer"
          >
            HTTP Inspector ({{ traceStore.count() }})
          </button>
        </div>
      </section>

      @if (facade.error()) {
        <div role="alert" class="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {{ facade.error() }}
        </div>
      }

      <div class="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <section aria-label="Pagamenti e simulazione webhook" class="lg:col-span-5">
          <div class="mb-3 flex items-center justify-between">
            <h2 class="font-display text-base font-semibold text-slate-900">Pagamenti (Stripe Mock)</h2>
            <span class="text-xs text-slate-500 tabular-nums">{{ facade.payments().length }} record</span>
          </div>

          @if (facade.payments().length === 0) {
            <div class="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
              Nessun pagamento presente. Avvia un pagamento dalla vista Ordini.
            </div>
          } @else {
            <div class="space-y-3">
              @for (payment of facade.payments(); track payment.id) {
                <article class="rounded-xl border border-slate-200 bg-white p-4">
                  <div class="flex items-start justify-between gap-3">
                    <div class="min-w-0">
                      <div class="flex flex-wrap items-center gap-2 text-xs">
                        <span class="font-mono font-semibold text-slate-900">
                          #{{ payment.id.slice(0, 8).toUpperCase() }}
                        </span>
                        <span class="text-slate-300">·</span>
                        <span [class]="paymentStatusClass(payment.status)" class="font-semibold">
                          {{ payment.getStatusLabel() }}
                        </span>
                      </div>
                      <p class="mt-1 text-xs text-slate-600 font-mono">
                        Ordine #{{ payment.orderId.slice(0, 8).toUpperCase() }}
                      </p>
                      <p class="mt-0.5 text-xs text-slate-400 tabular-nums">
                        {{ payment.createdAt | date: 'dd/MM/yyyy HH:mm:ss' }}
                      </p>
                    </div>

                    <span class="font-display text-base font-bold text-slate-900 tabular-nums">
                      {{ payment.amount.format() }}
                    </span>
                  </div>

                  @if (payment.canSimulateWebhook()) {
                    <div class="mt-3 border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        [disabled]="facade.busyKey() === 'webhook:' + payment.id"
                        (click)="facade.simulateStripeWebhook(payment.id)"
                        [attr.aria-label]="'Simula webhook per pagamento #' + payment.id.slice(0, 8).toUpperCase()"
                        class="w-full rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
                      >
                        {{
                          facade.busyKey() === 'webhook:' + payment.id
                            ? 'Invio webhook...'
                            : 'Simula Webhook checkout.session.completed'
                        }}
                      </button>
                    </div>
                  }
                </article>
              }
            </div>
          }
        </section>

        <section aria-label="Notifiche eventi di dominio" class="lg:col-span-7">
          <div class="mb-3 flex items-center justify-between">
            <h2 class="font-display text-base font-semibold text-slate-900">
              Domain Event Notifications
            </h2>
            <span class="text-xs text-slate-500 tabular-nums">
              {{ facade.notifications().length }} eventi registrati
            </span>
          </div>

          @if (facade.notifications().length === 0) {
            <div class="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
              Nessuna notifica registrata in <code class="font-mono text-xs">data/notifications.json</code>.
            </div>
          } @else {
            <ol class="overflow-hidden rounded-xl border border-slate-200 bg-white divide-y divide-slate-200">
              @for (item of facade.notifications(); track item.id) {
                <li class="p-4">
                  <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span class="font-mono font-semibold text-teal-700">{{ item.getEventKind() }}</span>
                    <span class="font-mono text-slate-400 tabular-nums">
                      {{ item.sentAt | date: 'dd/MM/yyyy HH:mm:ss' }}
                    </span>
                  </div>
                  <p class="mt-1 font-display text-sm font-semibold text-slate-900">
                    {{ item.subject }}
                  </p>
                  <p class="mt-1 text-sm text-slate-600">{{ item.message }}</p>
                  <p class="mt-1.5 text-xs text-slate-400 font-mono">
                    Destinatario: {{ item.recipientEmail }}
                  </p>
                </li>
              }
            </ol>
          }
        </section>
      </div>
    </div>
  `,
})
export class EventsPageComponent {
  readonly facade = inject(PaymentEventsFacade);
  readonly traceStore = inject(HttpTraceStore);

  paymentStatusClass(status: PaymentStatus): string {
    switch (status) {
      case 'succeeded':
        return 'text-emerald-700';
      case 'processing':
      case 'pending':
        return 'text-amber-700';
      case 'failed':
        return 'text-rose-700';
      case 'refunded':
        return 'text-slate-600';
    }
  }
}

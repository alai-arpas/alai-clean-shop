import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpTraceStore } from '../../shared/application/http-trace.store';
import { CustomerFacade } from '../application/facades/customer.facade';

@Component({
  selector: 'app-customers-page',
  standalone: true,
  imports: [DatePipe, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <section class="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 class="font-display text-3xl font-bold tracking-tight text-slate-900">
            Clienti
          </h1>
          <p class="mt-1.5 max-w-2xl text-sm text-slate-600">
            Bounded Context Customer: registra anagrafiche con validazione Value Object (Email e formato telefono E.164) sincronizzate con <code class="font-mono text-xs">data/customers.json</code>.
          </p>
        </div>

        <button
          type="button"
          (click)="traceStore.toggle()"
          class="self-start sm:self-auto rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          HTTP Inspector ({{ traceStore.count() }})
        </button>
      </section>

      <div class="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <section aria-label="Elenco clienti" class="lg:col-span-7">
          <div class="mb-3 flex items-center justify-between">
            <h2 class="font-display text-base font-semibold text-slate-900">Anagrafiche registrate</h2>
            <span class="text-xs text-slate-500 tabular-nums">
              {{ facade.count() }} {{ facade.count() === 1 ? 'cliente' : 'clienti' }}
            </span>
          </div>

          @if (facade.loading()) {
            <div class="h-48 rounded-xl border border-slate-200 bg-white animate-pulse"></div>
          } @else if (facade.customers().length === 0) {
            <div class="rounded-xl border border-slate-200 bg-white p-8 text-center">
              <p class="text-sm font-medium text-slate-900">Nessun cliente registrato</p>
              <p class="mt-1 text-xs text-slate-600">Usa il modulo a fianco per registrare il primo cliente.</p>
            </div>
          } @else {
            <div class="overflow-hidden rounded-xl border border-slate-200 bg-white divide-y divide-slate-200">
              @for (customer of facade.customers(); track customer.id) {
                <div class="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div class="min-w-0">
                    <p class="font-display text-sm font-semibold text-slate-900">
                      {{ customer.fullName }}
                    </p>
                    <p class="mt-0.5 text-xs text-slate-600 break-all">
                      {{ customer.email }}
                      @if (customer.phone) {
                        <span> · </span>
                        <span class="font-mono tabular-nums">{{ customer.phone }}</span>
                      }
                    </p>
                    <p class="mt-1 font-mono text-xs text-slate-400 tabular-nums">
                      ID {{ customer.id.slice(0, 8).toUpperCase() }} · Creato {{ customer.createdAt | date: 'dd/MM/yyyy HH:mm' }}
                    </p>
                  </div>

                  <button
                    type="button"
                    (click)="facade.remove(customer)"
                    [attr.aria-label]="'Elimina cliente ' + customer.fullName"
                    class="self-start sm:self-auto rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                  >
                    Elimina
                  </button>
                </div>
              }
            </div>
          }
        </section>

        <section aria-label="Registrazione nuovo cliente" class="lg:col-span-5">
          <div class="rounded-xl border border-slate-200 bg-white p-6">
            <h2 class="font-display text-base font-semibold text-slate-900">Registra Nuovo Cliente</h2>
            <p class="mt-1 text-xs text-slate-500">
              Il caso d’uso <code class="font-mono">RegisterCustomerUseCase</code> valida email e telefono prima della chiamata REST.
            </p>

            <form (ngSubmit)="submitCustomer()" class="mt-5 space-y-4">
              @if (formError()) {
                <div role="alert" class="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  {{ formError() }}
                </div>
              }

              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label for="cust-first-name" class="block text-xs font-medium text-slate-700">Nome</label>
                  <input
                    id="cust-first-name"
                    name="firstName"
                    type="text"
                    required
                    [(ngModel)]="draft.firstName"
                    placeholder="Giulia"
                    class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label for="cust-last-name" class="block text-xs font-medium text-slate-700">Cognome</label>
                  <input
                    id="cust-last-name"
                    name="lastName"
                    type="text"
                    required
                    [(ngModel)]="draft.lastName"
                    placeholder="Bianchi"
                    class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label for="cust-email" class="block text-xs font-medium text-slate-700">Email</label>
                <input
                  id="cust-email"
                  name="email"
                  type="email"
                  required
                  [(ngModel)]="draft.email"
                  placeholder="giulia.bianchi@example.com"
                  class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div>
                <label for="cust-phone" class="block text-xs font-medium text-slate-700">
                  Telefono (formato E.164)
                </label>
                <input
                  id="cust-phone"
                  name="phone"
                  type="tel"
                  required
                  [(ngModel)]="draft.phone"
                  placeholder="+393331234567"
                  class="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                [disabled]="facade.submitting()"
                class="w-full rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
              >
                {{ facade.submitting() ? 'Registrazione...' : 'Registra Cliente' }}
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  `,
})
export class CustomersPageComponent {
  readonly facade = inject(CustomerFacade);
  readonly traceStore = inject(HttpTraceStore);
  readonly formError = signal<string | null>(null);

  draft = {
    firstName: '',
    lastName: '',
    email: '',
    phone: '+393331234567',
  };

  async submitCustomer(): Promise<void> {
    this.formError.set(null);
    const created = await this.facade.register({
      firstName: this.draft.firstName,
      lastName: this.draft.lastName,
      email: this.draft.email,
      phone: this.draft.phone,
    });

    if (created) {
      this.draft = {
        firstName: '',
        lastName: '',
        email: '',
        phone: '+393331234567',
      };
    } else {
      this.formError.set(this.facade.error());
    }
  }
}

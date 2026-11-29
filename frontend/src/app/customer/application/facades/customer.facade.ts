import { Injectable, computed, inject, signal } from '@angular/core';
import { ToastStore } from '../../../shared/application/toast.store';
import { extractErrorMessage } from '../../../shared/infrastructure/http-error.util';
import { Customer } from '../../domain/customer.entity';
import { RegisterCustomerInput } from '../ports/customer.gateway.port';
import { DeleteCustomerUseCase } from '../use-cases/delete-customer.use-case';
import { LoadCustomersUseCase } from '../use-cases/load-customers.use-case';
import { RegisterCustomerUseCase } from '../use-cases/register-customer.use-case';

@Injectable({ providedIn: 'root' })
export class CustomerFacade {
  private readonly loadCustomersUseCase = inject(LoadCustomersUseCase);
  private readonly registerCustomerUseCase = inject(RegisterCustomerUseCase);
  private readonly deleteCustomerUseCase = inject(DeleteCustomerUseCase);
  private readonly toast = inject(ToastStore);

  private readonly _customers = signal<Customer[]>([]);
  private readonly _loading = signal(false);
  private readonly _submitting = signal(false);
  private readonly _error = signal<string | null>(null);

  readonly customers = this._customers.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly submitting = this._submitting.asReadonly();
  readonly error = this._error.asReadonly();
  readonly count = computed(() => this._customers().length);

  async load(): Promise<void> {
    this._loading.set(true);
    this._error.set(null);
    try {
      const list = await this.loadCustomersUseCase.execute();
      this._customers.set(list);
    } catch (err) {
      this._error.set(extractErrorMessage(err, 'Impossibile caricare i clienti'));
    } finally {
      this._loading.set(false);
    }
  }

  async register(input: RegisterCustomerInput): Promise<boolean> {
    this._submitting.set(true);
    this._error.set(null);
    try {
      await this.registerCustomerUseCase.execute(input);
      await this.load();
      this.toast.show(
        'success',
        'Cliente registrato',
        `${input.firstName.trim()} ${input.lastName.trim()}`,
      );
      return true;
    } catch (err) {
      const msg = extractErrorMessage(err, 'Registrazione cliente non riuscita');
      this._error.set(msg);
      this.toast.show('error', 'Errore registrazione', msg);
      return false;
    } finally {
      this._submitting.set(false);
    }
  }

  async remove(customer: Customer): Promise<void> {
    this._error.set(null);
    try {
      await this.deleteCustomerUseCase.execute(customer.id);
      this._customers.update((current) => current.filter((c) => c.id !== customer.id));
      this.toast.show('info', 'Cliente rimosso', customer.fullName);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Eliminazione cliente non riuscita');
      this._error.set(msg);
      this.toast.show('error', 'Errore eliminazione', msg);
    }
  }
}

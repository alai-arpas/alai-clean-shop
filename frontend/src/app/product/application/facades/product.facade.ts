import { Injectable, computed, inject, signal } from '@angular/core';
import { ToastStore } from '../../../shared/application/toast.store';
import { extractErrorMessage } from '../../../shared/infrastructure/http-error.util';
import { Product } from '../../domain/product.entity';
import { CreateProductInput } from '../ports/product.gateway.port';
import { CreateProductUseCase } from '../use-cases/create-product.use-case';
import { DeleteProductUseCase } from '../use-cases/delete-product.use-case';
import { LoadProductsUseCase } from '../use-cases/load-products.use-case';

@Injectable({ providedIn: 'root' })
export class ProductFacade {
  private readonly loadProductsUseCase = inject(LoadProductsUseCase);
  private readonly createProductUseCase = inject(CreateProductUseCase);
  private readonly deleteProductUseCase = inject(DeleteProductUseCase);
  private readonly toast = inject(ToastStore);

  private readonly _products = signal<Product[]>([]);
  private readonly _loading = signal(false);
  private readonly _submitting = signal(false);
  private readonly _error = signal<string | null>(null);
  private readonly _searchQuery = signal('');
  private readonly _onlyAvailable = signal(false);

  readonly products = this._products.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly submitting = this._submitting.asReadonly();
  readonly error = this._error.asReadonly();
  readonly searchQuery = this._searchQuery.asReadonly();
  readonly onlyAvailable = this._onlyAvailable.asReadonly();

  readonly filteredProducts = computed(() => {
    const query = this._searchQuery().trim().toLowerCase();
    const onlyAvailable = this._onlyAvailable();

    return this._products().filter((product) => {
      if (onlyAvailable && !product.canPurchase(1)) {
        return false;
      }
      if (!query) return true;
      return (
        product.name.toLowerCase().includes(query) ||
        product.sku.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query)
      );
    });
  });

  readonly activeCount = computed(
    () => this._products().filter((p) => p.isActive).length,
  );

  setSearchQuery(value: string): void {
    this._searchQuery.set(value);
  }

  setOnlyAvailable(value: boolean): void {
    this._onlyAvailable.set(value);
  }

  async load(): Promise<void> {
    this._loading.set(true);
    this._error.set(null);
    try {
      const list = await this.loadProductsUseCase.execute();
      this._products.set(list);
    } catch (err) {
      this._error.set(extractErrorMessage(err, 'Impossibile caricare il catalogo'));
    } finally {
      this._loading.set(false);
    }
  }

  async create(input: CreateProductInput): Promise<boolean> {
    this._submitting.set(true);
    this._error.set(null);
    try {
      await this.createProductUseCase.execute(input);
      await this.load();
      this.toast.show('success', 'Prodotto creato', `${input.name.trim()} (${input.sku.trim().toUpperCase()})`);
      return true;
    } catch (err) {
      const msg = extractErrorMessage(err, 'Creazione prodotto non riuscita');
      this._error.set(msg);
      this.toast.show('error', 'Errore prodotto', msg);
      return false;
    } finally {
      this._submitting.set(false);
    }
  }

  async remove(product: Product): Promise<void> {
    this._error.set(null);
    try {
      await this.deleteProductUseCase.execute(product.id);
      this._products.update((current) => current.filter((p) => p.id !== product.id));
      this.toast.show('info', 'Prodotto rimosso', product.name);
    } catch (err) {
      const msg = extractErrorMessage(err, 'Eliminazione non riuscita');
      this._error.set(msg);
      this.toast.show('error', 'Errore eliminazione', msg);
    }
  }
}

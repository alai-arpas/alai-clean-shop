import { DomainError } from '../../shared/domain/domain.error';
import { Money } from '../../shared/domain/money.vo';
import { UniqueId } from '../../shared/domain/unique-id.vo';
import { Sku } from './sku.vo';

export interface ProductProps {
  readonly id: UniqueId;
  readonly name: string;
  readonly description: string;
  readonly sku: Sku;
  readonly price: Money;
  readonly stock: number;
  readonly isActive: boolean;
  readonly lowStockThreshold: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export class Product {
  private constructor(private readonly props: ProductProps) {}

  static reconstitute(props: ProductProps): Product {
    if (!props.name.trim()) {
      throw new DomainError('Il nome prodotto è obbligatorio');
    }
    if (!Number.isInteger(props.stock) || props.stock < 0) {
      throw new DomainError('Lo stock deve essere un intero non negativo');
    }
    return new Product(props);
  }

  get id(): string {
    return this.props.id.getValue();
  }

  get name(): string {
    return this.props.name;
  }

  get description(): string {
    return this.props.description;
  }

  get sku(): string {
    return this.props.sku.getValue();
  }

  get price(): Money {
    return this.props.price;
  }

  get stock(): number {
    return this.props.stock;
  }

  get isActive(): boolean {
    return this.props.isActive;
  }

  get lowStockThreshold(): number {
    return this.props.lowStockThreshold;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  isOutOfStock(): boolean {
    return this.props.stock <= 0;
  }

  isLowStock(): boolean {
    return this.props.stock > 0 && this.props.stock <= this.props.lowStockThreshold;
  }

  canPurchase(quantity = 1): boolean {
    return this.props.isActive && quantity > 0 && this.props.stock >= quantity;
  }

  getStockLabel(): string {
    if (!this.props.isActive) return 'Archiviato';
    if (this.isOutOfStock()) return 'Esaurito';
    if (this.isLowStock()) return `Scorta bassa (${this.props.stock})`;
    return `${this.props.stock} disponibili`;
  }

  getImageUrl(): string | null {
    const sku = this.sku;
    const lowerName = this.name.toLowerCase();
    if (sku === 'BOOK-001' || lowerName.includes('book') || lowerName.includes('architecture')) {
      return '/images/product_clean_arch_book.jpg';
    }
    if (sku === 'KEYB-065' || lowerName.includes('keyboard') || lowerName.includes('tastiera')) {
      return '/images/product_mechanical_keyboard.jpg';
    }
    if (sku === 'DESK-012' || lowerName.includes('mug') || lowerName.includes('ceramic') || lowerName.includes('pour-over')) {
      return '/images/product_ceramic_desk_mug.jpg';
    }
    return null;
  }
}

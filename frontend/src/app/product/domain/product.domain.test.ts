import test from 'node:test';
import assert from 'node:assert/strict';
import { Sku } from './sku.vo';
import { Product } from './product.entity';
import { Money } from '../../shared/domain/money.vo';
import { UniqueId } from '../../shared/domain/unique-id.vo';
import { DomainError } from '../../shared/domain/domain.error';

test('Sku normalizes to uppercase and validates pattern', () => {
  const sku = Sku.create(' book-001 ');
  assert.equal(sku.getValue(), 'BOOK-001');
  assert.throws(() => Sku.create('ab'), DomainError);
  assert.throws(() => Sku.create('BAD SKU!'), DomainError);
});

test('Product enforces stock rules and resolves curated studio images', () => {
  const book = Product.reconstitute({
    id: UniqueId.create('p-1'),
    name: 'Clean Architecture Book',
    description: 'Essential software design book',
    sku: Sku.create('BOOK-001'),
    price: Money.create(45.5, 'EUR'),
    stock: 3,
    isActive: true,
    lowStockThreshold: 5,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  assert.equal(book.isLowStock(), true);
  assert.equal(book.canPurchase(3), true);
  assert.equal(book.canPurchase(4), false);
  assert.equal(book.getImageUrl(), '/images/product_clean_arch_book.jpg');
});

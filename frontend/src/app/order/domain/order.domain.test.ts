import test from 'node:test';
import assert from 'node:assert/strict';
import { OrderStatus } from './order-status.vo';
import { ShippingAddress } from './shipping-address.vo';
import { OrderItem } from './order-item.entity';
import { Money } from '../../shared/domain/money.vo';
import { DomainError } from '../../shared/domain/domain.error';

test('OrderStatus enforces valid FSM transitions matching backend', () => {
  const pending = OrderStatus.pending();
  assert.equal(pending.canConfirm(), true);
  assert.equal(pending.canCancel(), true);
  assert.equal(pending.canShip(), false);
  assert.equal(pending.canDeliver(), false);

  const confirmed = pending.confirm();
  assert.equal(confirmed.getValue(), 'confirmed');
  assert.equal(confirmed.canShip(), true);
  assert.equal(confirmed.canCancel(), true);
  assert.equal(confirmed.canDeliver(), false);

  const shipped = confirmed.ship();
  assert.equal(shipped.canDeliver(), true);
  assert.equal(shipped.canCancel(), false);

  const delivered = shipped.deliver();
  assert.equal(delivered.canCancel(), false);
  assert.equal(delivered.canConfirm(), false);

  assert.throws(() => pending.ship(), DomainError);
  assert.throws(() => delivered.cancel(), DomainError);
});

test('ShippingAddress trims fields and rejects missing values', () => {
  const addr = ShippingAddress.create({
    street: ' Via Roma 10 ',
    city: 'Milano',
    state: 'MI',
    zipCode: '20100',
    country: 'IT',
  });
  assert.equal(addr.formatSingleLine(), 'Via Roma 10, 20100 Milano (MI), IT');
  assert.throws(
    () =>
      ShippingAddress.create({
        street: '',
        city: 'Milano',
        state: 'MI',
        zipCode: '20100',
        country: 'IT',
      }),
    DomainError,
  );
});

test('OrderItem computes net total and rejects excessive discount', () => {
  const item = OrderItem.create({
    productId: 'p-1',
    productName: 'Book',
    unitPrice: Money.create(45.5, 'EUR'),
    quantity: 2,
    discount: Money.create(5, 'EUR'),
  });
  assert.equal(item.subtotal.getAmount(), 91);
  assert.equal(item.total.getAmount(), 86);

  assert.throws(
    () =>
      OrderItem.create({
        productId: 'p-1',
        productName: 'Book',
        unitPrice: Money.create(10, 'EUR'),
        quantity: 1,
        discount: Money.create(15, 'EUR'),
      }),
    DomainError,
  );
});

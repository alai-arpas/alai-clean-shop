import test from 'node:test';
import assert from 'node:assert/strict';
import { Money } from './money.vo';
import { DomainError } from './domain.error';

test('Money handles floating point arithmetic safely via cents', () => {
  const a = Money.create(0.1, 'EUR');
  const b = Money.create(0.2, 'EUR');
  const sum = a.add(b);
  assert.equal(sum.getAmount(), 0.3);
  assert.equal(sum.getAmountInCents(), 30);
});

test('Money creates from cents accurately', () => {
  const m = Money.fromCents(4550, 'eur');
  assert.equal(m.getAmount(), 45.5);
  assert.equal(m.getCurrency(), 'EUR');
});

test('Money multiplies and subtracts properly', () => {
  const unit = Money.create(45.5, 'EUR');
  const subtotal = unit.multiply(3);
  assert.equal(subtotal.getAmount(), 136.5);
  const net = subtotal.subtract(Money.create(10, 'EUR'));
  assert.equal(net.getAmount(), 126.5);
});

test('Money rejects negative amounts and currency mismatch', () => {
  assert.throws(() => Money.create(-1, 'EUR'), DomainError);
  assert.throws(
    () => Money.create(10, 'EUR').add(Money.create(5, 'USD')),
    DomainError,
  );
  assert.throws(
    () => Money.create(10, 'EUR').subtract(Money.create(15, 'EUR')),
    DomainError,
  );
  assert.throws(() => Money.create(10, 'JPY'), DomainError);
});

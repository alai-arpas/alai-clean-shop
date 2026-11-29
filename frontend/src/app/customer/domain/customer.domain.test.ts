import test from 'node:test';
import assert from 'node:assert/strict';
import { Email } from './email.vo';
import { Customer } from './customer.entity';
import { UniqueId } from '../../shared/domain/unique-id.vo';
import { DomainError } from '../../shared/domain/domain.error';

test('Email normalizes lowercase and rejects malformed addresses', () => {
  const email = Email.create(' Mario.Rossi@Example.COM ');
  assert.equal(email.getValue(), 'mario.rossi@example.com');
  assert.throws(() => Email.create('not-an-email'), DomainError);
  assert.throws(() => Email.create(''), DomainError);
});

test('Customer exposes fullName and initials', () => {
  const customer = Customer.reconstitute({
    id: UniqueId.create('c-1'),
    email: Email.create('elena@example.com'),
    firstName: 'Elena',
    lastName: 'Verdi',
    phone: '+393331234567',
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  assert.equal(customer.fullName, 'Elena Verdi');
  assert.equal(customer.initials, 'EV');
});

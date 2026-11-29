import { DomainError } from './domain.error';

const SUPPORTED_CURRENCIES = new Set(['EUR', 'USD', 'GBP']);

export class Money {
  private constructor(
    private readonly amountInCents: number,
    private readonly currency: string,
  ) {}

  static create(amount: number, currency = 'EUR'): Money {
    if (!Number.isFinite(amount)) {
      throw new DomainError('Amount must be a finite number');
    }
    if (amount < 0) {
      throw new DomainError('Money amount cannot be negative');
    }
    const normalizedCurrency = currency.trim().toUpperCase();
    if (!SUPPORTED_CURRENCIES.has(normalizedCurrency)) {
      throw new DomainError(`Unsupported currency: ${currency}`);
    }
    return new Money(Math.round(amount * 100), normalizedCurrency);
  }

  static fromCents(cents: number, currency = 'EUR'): Money {
    if (!Number.isFinite(cents) || cents < 0) {
      throw new DomainError('Money cents amount cannot be negative');
    }
    const normalizedCurrency = currency.trim().toUpperCase();
    if (!SUPPORTED_CURRENCIES.has(normalizedCurrency)) {
      throw new DomainError(`Unsupported currency: ${currency}`);
    }
    return new Money(Math.round(cents), normalizedCurrency);
  }

  static zero(currency = 'EUR'): Money {
    return Money.fromCents(0, currency);
  }

  getAmount(): number {
    return this.amountInCents / 100;
  }

  getAmountInCents(): number {
    return this.amountInCents;
  }

  getCurrency(): string {
    return this.currency;
  }

  add(other: Money): Money {
    this.ensureSameCurrency(other);
    return new Money(this.amountInCents + other.amountInCents, this.currency);
  }

  subtract(other: Money): Money {
    this.ensureSameCurrency(other);
    const diff = this.amountInCents - other.amountInCents;
    if (diff < 0) {
      throw new DomainError('Resulting money amount cannot be negative');
    }
    return new Money(diff, this.currency);
  }

  multiply(factor: number): Money {
    if (!Number.isFinite(factor) || factor < 0) {
      throw new DomainError('Multiplier must be a non-negative number');
    }
    return new Money(Math.round(this.amountInCents * factor), this.currency);
  }

  equals(other: Money): boolean {
    return (
      this.amountInCents === other.amountInCents &&
      this.currency === other.currency
    );
  }

  format(locale = 'it-IT'): string {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: this.currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(this.getAmount());
  }

  private ensureSameCurrency(other: Money): void {
    if (this.currency !== other.currency) {
      throw new DomainError(
        `Cannot operate on different currencies: ${this.currency} vs ${other.currency}`,
      );
    }
  }
}

import { DomainError } from '../../shared/domain/domain.error';

const SKU_PATTERN = /^[A-Z0-9-]{3,32}$/;

export class Sku {
  private constructor(private readonly value: string) {}

  static create(raw: string): Sku {
    const normalized = raw.trim().toUpperCase();
    if (!SKU_PATTERN.test(normalized)) {
      throw new DomainError(
        'SKU non valido: usa 3-32 caratteri alfanumerici o trattini (es. BOOK-001)',
      );
    }
    return new Sku(normalized);
  }

  getValue(): string {
    return this.value;
  }

  equals(other: Sku): boolean {
    return this.value === other.value;
  }
}

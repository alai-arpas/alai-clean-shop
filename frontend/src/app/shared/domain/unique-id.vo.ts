import { DomainError } from './domain.error';

export class UniqueId {
  private constructor(private readonly value: string) {}

  static create(id?: string): UniqueId {
    const resolved = id?.trim() || crypto.randomUUID();
    if (!resolved) {
      throw new DomainError('Identifier cannot be empty');
    }
    return new UniqueId(resolved);
  }

  getValue(): string {
    return this.value;
  }

  equals(other: UniqueId): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}

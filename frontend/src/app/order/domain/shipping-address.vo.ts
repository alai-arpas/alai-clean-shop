import { DomainError } from '../../shared/domain/domain.error';

export interface ShippingAddressProps {
  readonly street: string;
  readonly city: string;
  readonly state: string;
  readonly zipCode: string;
  readonly country: string;
}

export class ShippingAddress {
  private constructor(private readonly props: ShippingAddressProps) {}

  static create(props: ShippingAddressProps): ShippingAddress {
    const street = props.street.trim();
    const city = props.city.trim();
    const state = props.state.trim();
    const zipCode = props.zipCode.trim();
    const country = props.country.trim().toUpperCase();

    if (!street) throw new DomainError('Via/Indirizzo di spedizione obbligatorio');
    if (!city) throw new DomainError('Città di spedizione obbligatoria');
    if (!state) throw new DomainError('Provincia/Stato obbligatorio');
    if (!zipCode) throw new DomainError('CAP obbligatorio');
    if (country.length !== 2) {
      throw new DomainError('Il paese deve essere un codice ISO di 2 lettere (es. IT)');
    }

    return new ShippingAddress({ street, city, state, zipCode, country });
  }

  get street(): string {
    return this.props.street;
  }

  get city(): string {
    return this.props.city;
  }

  get state(): string {
    return this.props.state;
  }

  get zipCode(): string {
    return this.props.zipCode;
  }

  get country(): string {
    return this.props.country;
  }

  formatSingleLine(): string {
    return `${this.props.street}, ${this.props.zipCode} ${this.props.city} (${this.props.state}), ${this.props.country}`;
  }
}

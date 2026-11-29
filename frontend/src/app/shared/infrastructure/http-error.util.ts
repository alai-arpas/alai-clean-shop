import { HttpErrorResponse } from '@angular/common/http';
import { DomainError } from '../domain/domain.error';

export function extractErrorMessage(error: unknown, fallback = 'Operazione non riuscita'): string {
  if (error instanceof DomainError) {
    return error.message;
  }
  if (error instanceof HttpErrorResponse) {
    const body = error.error;
    if (body && typeof body === 'object') {
      const msg = (body as { message?: string | string[] }).message;
      if (Array.isArray(msg) && msg.length > 0) {
        return msg.join(' · ');
      }
      if (typeof msg === 'string' && msg.trim().length > 0) {
        return msg;
      }
    }
    if (error.status === 0) {
      return 'Backend non raggiungibile su porta 3000';
    }
    return `Errore HTTP ${error.status}`;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

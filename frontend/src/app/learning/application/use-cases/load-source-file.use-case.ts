import { Injectable, inject } from '@angular/core';
import { DomainError } from '../../../shared/domain/domain.error';
import { LEARNING_GATEWAY_PORT, SourceFileDocument } from '../ports/learning.gateway.port';

@Injectable({ providedIn: 'root' })
export class LoadSourceFileUseCase {
  private readonly gateway = inject(LEARNING_GATEWAY_PORT);

  execute(path: string): Promise<SourceFileDocument> {
    const clean = path.trim();
    if (
      !clean.startsWith('src/') &&
      !clean.startsWith('frontend/src/') &&
      !clean.startsWith('docs/')
    ) {
      throw new DomainError('Percorso file sorgente non consentito');
    }
    return this.gateway.readSourceFile(clean);
  }
}

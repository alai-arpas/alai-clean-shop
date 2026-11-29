import { Injectable, inject } from '@angular/core';
import { DomainError } from '../../../shared/domain/domain.error';
import { LEARNING_GATEWAY_PORT, StudyDocDocument } from '../ports/learning.gateway.port';

@Injectable({ providedIn: 'root' })
export class LoadStudyDocUseCase {
  private readonly gateway = inject(LEARNING_GATEWAY_PORT);

  execute(path: string): Promise<StudyDocDocument> {
    const clean = path.trim();
    if (!clean.startsWith('docs/') || !clean.endsWith('.md')) {
      throw new DomainError('Percorso documento non valido');
    }
    return this.gateway.readStudyDoc(clean);
  }
}

import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  LearningGatewayPort,
  SourceFileDocument,
  StudyDocDocument,
} from '../application/ports/learning.gateway.port';

@Injectable({ providedIn: 'root' })
export class HttpLearningAdapter implements LearningGatewayPort {
  private readonly http = inject(HttpClient);

  readStudyDoc(path: string): Promise<StudyDocDocument> {
    const params = new HttpParams().set('path', path);
    return firstValueFrom(
      this.http.get<StudyDocDocument>('/playground/docs/content', { params }),
    );
  }

  readSourceFile(path: string): Promise<SourceFileDocument> {
    const params = new HttpParams().set('path', path);
    return firstValueFrom(
      this.http.get<SourceFileDocument>('/playground/source', { params }),
    );
  }
}

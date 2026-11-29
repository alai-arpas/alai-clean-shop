import { InjectionToken } from '@angular/core';

export interface StudyDocDocument {
  readonly path: string;
  readonly content: string;
}

export interface SourceFileDocument {
  readonly path: string;
  readonly language: string;
  readonly content: string;
}

export interface LearningGatewayPort {
  readStudyDoc(path: string): Promise<StudyDocDocument>;
  readSourceFile(path: string): Promise<SourceFileDocument>;
}

export const LEARNING_GATEWAY_PORT = new InjectionToken<LearningGatewayPort>(
  'LEARNING_GATEWAY_PORT',
);

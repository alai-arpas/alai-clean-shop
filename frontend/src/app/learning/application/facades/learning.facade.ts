import { Injectable, computed, inject, signal } from '@angular/core';
import { extractErrorMessage } from '../../../shared/infrastructure/http-error.util';
import { C4_DIAGRAMS, C4Diagram, C4LevelId, C4Node } from '../../domain/c4-diagram.model';
import { STUDY_DOC_CATALOG, StudyDocEntry } from '../../domain/study-catalog.model';
import { LoadSourceFileUseCase } from '../use-cases/load-source-file.use-case';
import { LoadStudyDocUseCase } from '../use-cases/load-study-doc.use-case';

export type LearningMode = 'c4' | 'docs';

export interface SourceViewerState {
  readonly open: boolean;
  readonly path: string;
  readonly language: string;
  readonly content: string;
  readonly loading: boolean;
  readonly error: string | null;
}

@Injectable({ providedIn: 'root' })
export class LearningFacade {
  private readonly loadStudyDocUseCase = inject(LoadStudyDocUseCase);
  private readonly loadSourceFileUseCase = inject(LoadSourceFileUseCase);

  private readonly docCache = new Map<string, string>();
  private readonly sourceCache = new Map<string, { language: string; content: string }>();

  readonly diagrams = C4_DIAGRAMS;
  readonly catalog = STUDY_DOC_CATALOG;
  readonly essentialDocs = STUDY_DOC_CATALOG.filter((d) => d.category === 'essentials');
  readonly pathDocs = STUDY_DOC_CATALOG.filter((d) => d.category === 'paths');
  readonly architectureDocs = STUDY_DOC_CATALOG.filter((d) => d.category === 'architecture');

  private readonly _mode = signal<LearningMode>('c4');
  private readonly _activeDiagramId = signal<C4LevelId>('l2-container');
  private readonly _selectedNodeId = signal<string | null>('l2-angular');

  private readonly _activeDocPath = signal<string>('docs/study/06-angular-ddd-essentials.md');
  private readonly _docContent = signal<string>('');
  private readonly _docLoading = signal<boolean>(false);
  private readonly _docError = signal<string | null>(null);

  private readonly _sourceViewer = signal<SourceViewerState>({
    open: false,
    path: '',
    language: 'typescript',
    content: '',
    loading: false,
    error: null,
  });

  readonly mode = this._mode.asReadonly();
  readonly activeDiagramId = this._activeDiagramId.asReadonly();
  readonly selectedNodeId = this._selectedNodeId.asReadonly();
  readonly activeDocPath = this._activeDocPath.asReadonly();
  readonly docContent = this._docContent.asReadonly();
  readonly docLoading = this._docLoading.asReadonly();
  readonly docError = this._docError.asReadonly();
  readonly sourceViewer = this._sourceViewer.asReadonly();

  readonly activeDiagram = computed<C4Diagram>(
    () => this.diagrams.find((d) => d.id === this._activeDiagramId()) ?? this.diagrams[0],
  );

  readonly selectedNode = computed<C4Node | null>(() => {
    const diagram = this.activeDiagram();
    const id = this._selectedNodeId();
    if (!id) return diagram.nodes[0] ?? null;
    return diagram.nodes.find((n) => n.id === id) ?? diagram.nodes[0] ?? null;
  });

  readonly activeDocMeta = computed<StudyDocEntry | null>(
    () => this.catalog.find((item) => item.path === this._activeDocPath()) ?? null,
  );

  setMode(mode: LearningMode): void {
    this._mode.set(mode);
    if (mode === 'docs' && !this._docContent() && !this._docLoading()) {
      void this.openDoc(this._activeDocPath());
    }
  }

  selectDiagram(id: C4LevelId): void {
    this._activeDiagramId.set(id);
    const next = this.diagrams.find((d) => d.id === id);
    this._selectedNodeId.set(next?.nodes[0]?.id ?? null);
    this._mode.set('c4');
  }

  selectNode(nodeId: string): void {
    this._selectedNodeId.set(nodeId);
  }

  async openDoc(path: string): Promise<void> {
    this._mode.set('docs');
    this._activeDocPath.set(path);
    this._docError.set(null);

    const cached = this.docCache.get(path);
    if (cached !== undefined) {
      this._docContent.set(cached);
      return;
    }

    this._docLoading.set(true);
    try {
      const doc = await this.loadStudyDocUseCase.execute(path);
      this.docCache.set(path, doc.content);
      if (this._activeDocPath() === path) {
        this._docContent.set(doc.content);
      }
    } catch (err) {
      this._docError.set(extractErrorMessage(err, 'Impossibile caricare la scheda'));
    } finally {
      this._docLoading.set(false);
    }
  }

  async prefetchDoc(path: string): Promise<void> {
    if (this.docCache.has(path)) {
      if (this._activeDocPath() === path && !this._docContent()) {
        this._docContent.set(this.docCache.get(path)!);
      }
      return;
    }

    try {
      const doc = await this.loadStudyDocUseCase.execute(path);
      this.docCache.set(path, doc.content);
      if (this._activeDocPath() === path && !this._docContent()) {
        this._docContent.set(doc.content);
      }
    } catch {
      // Silent prefetch failure; explicit openDoc() will display an error if needed
    }
  }

  async openSourceFile(path: string): Promise<void> {
    const cached = this.sourceCache.get(path);
    if (cached) {
      this._sourceViewer.set({
        open: true,
        path,
        language: cached.language,
        content: cached.content,
        loading: false,
        error: null,
      });
      return;
    }

    this._sourceViewer.set({
      open: true,
      path,
      language: 'typescript',
      content: '',
      loading: true,
      error: null,
    });

    try {
      const file = await this.loadSourceFileUseCase.execute(path);
      this.sourceCache.set(path, { language: file.language, content: file.content });
      this._sourceViewer.set({
        open: true,
        path: file.path,
        language: file.language,
        content: file.content,
        loading: false,
        error: null,
      });
    } catch (err) {
      this._sourceViewer.update((prev) => ({
        ...prev,
        loading: false,
        error: extractErrorMessage(err, 'Impossibile leggere il file sorgente'),
      }));
    }
  }

  closeSourceViewer(): void {
    this._sourceViewer.update((prev) => ({ ...prev, open: false }));
  }
}

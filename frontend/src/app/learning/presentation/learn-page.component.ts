import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { HttpTraceStore } from '../../shared/application/http-trace.store';
import { LearningFacade } from '../application/facades/learning.facade';
import { C4LevelId } from '../domain/c4-diagram.model';
import { resolveDocHref } from '../domain/doc-link.resolver';
import { MarkdownRendererService } from '../infrastructure/markdown-renderer.service';
import { C4CanvasComponent } from './c4-canvas.component';
import { SourceCodeDrawerComponent } from './source-code-drawer.component';

@Component({
  selector: 'app-learn-page',
  standalone: true,
  imports: [C4CanvasComponent, SourceCodeDrawerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <section class="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 class="font-display text-3xl font-bold tracking-tight text-slate-900">
            Guida Interattiva &amp; Diagrammi C4
          </h1>
          <p class="mt-1.5 max-w-2xl text-sm text-slate-600">
            Esplora l’architettura Clean Shop con diagrammi C4 interattivi e consulta tutte le schede di studio con apertura diretta del codice sorgente.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <div role="tablist" aria-label="Modalità guida" class="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="facade.mode() === 'c4'"
              (click)="facade.setMode('c4')"
              class="rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors cursor-pointer"
              [class.bg-teal-700]="facade.mode() === 'c4'"
              [class.text-white]="facade.mode() === 'c4'"
              [class.text-slate-700]="facade.mode() !== 'c4'"
            >
              Diagrammi C4
            </button>
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="facade.mode() === 'docs'"
              (click)="facade.setMode('docs')"
              class="rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors cursor-pointer"
              [class.bg-teal-700]="facade.mode() === 'docs'"
              [class.text-white]="facade.mode() === 'docs'"
              [class.text-slate-700]="facade.mode() !== 'docs'"
            >
              Schede di Studio
            </button>
          </div>

          <button
            type="button"
            (click)="traceStore.toggle()"
            class="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            HTTP Inspector ({{ traceStore.count() }})
          </button>
        </div>
      </section>

      @if (facade.mode() === 'c4') {
        <section class="mt-6" aria-label="Esploratore diagrammi C4">
          <app-c4-canvas />
        </section>
      } @else {
        <section class="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12" aria-label="Schede di studio">
          <aside class="lg:col-span-4 xl:col-span-3 space-y-6">
            <div>
              <h2 class="font-display text-xs font-semibold uppercase tracking-wider text-slate-500">
                Schede Concetti (01 → 07)
              </h2>
              <nav aria-label="Schede essenziali" class="mt-2 space-y-1">
                @for (doc of facade.essentialDocs; track doc.id) {
                  <button
                    type="button"
                    (click)="facade.openDoc(doc.path)"
                    class="flex w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors cursor-pointer"
                    [class.bg-teal-50]="facade.activeDocPath() === doc.path"
                    [class.text-teal-900]="facade.activeDocPath() === doc.path"
                    [class.font-semibold]="facade.activeDocPath() === doc.path"
                    [class.text-slate-700]="facade.activeDocPath() !== doc.path"
                    [class.hover:bg-white]="facade.activeDocPath() !== doc.path"
                  >
                    <span class="font-mono text-xs text-teal-700 mt-0.5 shrink-0">{{ doc.code }}</span>
                    <span class="min-w-0 truncate">{{ doc.title }}</span>
                  </button>
                }
              </nav>
            </div>

            <div>
              <h2 class="font-display text-xs font-semibold uppercase tracking-wider text-slate-500">
                Percorsi &amp; Doc Tecnici (08 → 10)
              </h2>
              <nav aria-label="Percorsi di apprendimento e risorse" class="mt-2 space-y-1">
                @for (doc of facade.pathDocs; track doc.id) {
                  <button
                    type="button"
                    (click)="facade.openDoc(doc.path)"
                    class="flex w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors cursor-pointer"
                    [class.bg-teal-50]="facade.activeDocPath() === doc.path"
                    [class.text-teal-900]="facade.activeDocPath() === doc.path"
                    [class.font-semibold]="facade.activeDocPath() === doc.path"
                    [class.text-slate-700]="facade.activeDocPath() !== doc.path"
                    [class.hover:bg-white]="facade.activeDocPath() !== doc.path"
                  >
                    <span class="font-mono text-xs text-sky-700 mt-0.5 shrink-0">{{ doc.code }}</span>
                    <span class="min-w-0 truncate">{{ doc.title }}</span>
                  </button>
                }
              </nav>
            </div>

            <div>
              <h2 class="font-display text-xs font-semibold uppercase tracking-wider text-slate-500">
                Architettura C4 &amp; Riferimenti
              </h2>
              <nav aria-label="Documenti C4" class="mt-2 space-y-1">
                @for (doc of facade.architectureDocs; track doc.id) {
                  <button
                    type="button"
                    (click)="facade.openDoc(doc.path)"
                    class="flex w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors cursor-pointer"
                    [class.bg-teal-50]="facade.activeDocPath() === doc.path"
                    [class.text-teal-900]="facade.activeDocPath() === doc.path"
                    [class.font-semibold]="facade.activeDocPath() === doc.path"
                    [class.text-slate-700]="facade.activeDocPath() !== doc.path"
                    [class.hover:bg-white]="facade.activeDocPath() !== doc.path"
                  >
                    <span class="font-mono text-xs text-slate-500 mt-0.5 shrink-0">{{ doc.code }}</span>
                    <span class="min-w-0 truncate">{{ doc.title }}</span>
                  </button>
                }
              </nav>
            </div>
          </aside>

          <article class="lg:col-span-8 xl:col-span-9 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
            @if (facade.docError()) {
              <div role="alert" class="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                {{ facade.docError() }}
              </div>
            } @else if (facade.docLoading()) {
              <div class="space-y-3 animate-pulse">
                <div class="h-7 w-2/3 rounded bg-slate-100"></div>
                <div class="h-4 w-full rounded bg-slate-100"></div>
                <div class="h-4 w-5/6 rounded bg-slate-100"></div>
                <div class="h-32 w-full rounded bg-slate-100"></div>
              </div>
            } @else {
              @if (facade.activeDocMeta(); as meta) {
                <div class="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 text-xs text-slate-500">
                  <span class="font-mono">{{ meta.path }}</span>
                  <span>Clicca su qualsiasi file <code class="font-mono">.ts</code> per aprirlo nel pannello codice</span>
                </div>
              }

              <div
                class="study-prose max-w-none"
                [innerHTML]="renderedDocHtml()"
                (click)="onMarkdownClick($event)"
              ></div>
            }
          </article>
        </section>
      }

      <app-source-code-drawer />
    </div>
  `,
})
export class LearnPageComponent implements OnInit {
  readonly facade = inject(LearningFacade);
  readonly traceStore = inject(HttpTraceStore);
  private readonly renderer = inject(MarkdownRendererService);
  private readonly sanitizer = inject(DomSanitizer);

  readonly renderedDocHtml = computed<SafeHtml>(() => {
    const md = this.facade.docContent();
    if (!md) return '';
    // MarkdownRendererService.renderMarkdown sanitizes HTML via DOMPurify before returning
    const safeHtml = this.renderer.renderMarkdown(md, this.facade.activeDocPath());
    return this.sanitizer.bypassSecurityTrustHtml(safeHtml);
  });

  ngOnInit(): void {
    // Pre-fetch default study doc silently so switching to Schede di Studio is instant
    if (!this.facade.docContent()) {
      void this.facade.prefetchDoc(this.facade.activeDocPath());
    }
  }

  onMarkdownClick(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (!target) return;

    const c4Button = target.closest<HTMLElement>('[data-open-c4]');
    if (c4Button) {
      const level = c4Button.getAttribute('data-open-c4') as C4LevelId | null;
      if (level) {
        event.preventDefault();
        this.facade.selectDiagram(level);
      }
      return;
    }

    const anchor = target.closest<HTMLAnchorElement>('a[href]');
    if (!anchor) return;

    const rawHref = anchor.getAttribute('href') ?? '';
    const resolved = resolveDocHref(this.facade.activeDocPath(), rawHref);

    if (resolved.kind === 'doc') {
      event.preventDefault();
      void this.facade.openDoc(resolved.path);
      return;
    }

    if (resolved.kind === 'source') {
      event.preventDefault();
      void this.facade.openSourceFile(resolved.path);
      return;
    }

    if (resolved.kind === 'external') {
      anchor.setAttribute('target', '_blank');
      anchor.setAttribute('rel', 'noopener noreferrer');
      return;
    }

    if (resolved.kind === 'blocked') {
      event.preventDefault();
    }
  }
}

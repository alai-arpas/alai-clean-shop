import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { LearningFacade } from '../application/facades/learning.facade';
import { MarkdownRendererService } from '../infrastructure/markdown-renderer.service';

@Component({
  selector: 'app-source-code-drawer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (facade.sourceViewer().open) {
      <div
        class="fixed inset-0 z-50 flex justify-end bg-slate-900/45 backdrop-blur-[1px]"
        (click)="facade.closeSourceViewer()"
      >
        <aside
          role="dialog"
          aria-modal="true"
          aria-labelledby="source-viewer-title"
          class="flex h-full w-full max-w-3xl flex-col border-l border-slate-200 bg-white shadow-2xl"
          (click)="$event.stopPropagation()"
        >
          <div class="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <div class="min-w-0">
              <p class="text-xs font-medium text-slate-500">Codice Sorgente del Repository</p>
              <h2
                id="source-viewer-title"
                class="truncate font-mono text-sm font-semibold text-slate-900"
              >
                {{ facade.sourceViewer().path }}
              </h2>
            </div>

            <button
              type="button"
              (click)="facade.closeSourceViewer()"
              aria-label="Chiudi visualizzatore codice"
              class="shrink-0 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Chiudi
            </button>
          </div>

          <div class="flex-1 overflow-auto bg-[#0f172a] p-4">
            @if (facade.sourceViewer().loading) {
              <p class="font-mono text-xs text-slate-400">Caricamento file sorgente...</p>
            } @else if (facade.sourceViewer().error) {
              <div role="alert" class="rounded-lg border border-rose-500/40 bg-rose-950/60 p-4 text-sm text-rose-200">
                {{ facade.sourceViewer().error }}
              </div>
            } @else {
              <div class="flex font-mono text-xs leading-6">
                <div
                  aria-hidden="true"
                  class="select-none pr-4 text-right text-slate-500 tabular-nums border-r border-slate-800 mr-4"
                >
                  @for (lineNum of lineNumbers(); track lineNum) {
                    <div>{{ lineNum }}</div>
                  }
                </div>
                <pre class="flex-1 overflow-x-auto text-slate-100"><code class="hljs" [innerHTML]="highlightedHtml()"></code></pre>
              </div>
            }
          </div>
        </aside>
      </div>
    }
  `,
})
export class SourceCodeDrawerComponent {
  readonly facade = inject(LearningFacade);
  private readonly renderer = inject(MarkdownRendererService);
  private readonly sanitizer = inject(DomSanitizer);

  readonly lineNumbers = computed(() => {
    const content = this.facade.sourceViewer().content;
    if (!content) return [];
    const count = content.split('\n').length;
    return Array.from({ length: count }, (_, idx) => idx + 1);
  });

  readonly highlightedHtml = computed<SafeHtml>(() => {
    const state = this.facade.sourceViewer();
    if (!state.content) return '';
    // MarkdownRendererService.highlightCode sanitizes through DOMPurify before returning
    const safe = this.renderer.highlightCode(state.content, state.language);
    return this.sanitizer.bypassSecurityTrustHtml(safe);
  });
}

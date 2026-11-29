import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { HttpTraceStore } from '../application/http-trace.store';

@Component({
  selector: 'app-http-inspector',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (traceStore.isOpen()) {
      <section
        aria-label="HTTP Inspector"
        class="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white shadow-2xl"
      >
        <div class="mx-auto flex h-12 max-w-7xl items-center justify-between border-b border-slate-200 px-4 sm:px-6 lg:px-8">
          <div class="flex items-center gap-3 text-sm">
            <h2 class="font-display font-semibold text-slate-900">HTTP Inspector</h2>
            <span class="text-slate-400">·</span>
            <span class="tabular-nums text-slate-600">{{ traceStore.count() }} chiamate</span>
            @if (traceStore.errorCount() > 0) {
              <span class="text-slate-400">·</span>
              <span class="tabular-nums font-medium text-rose-700">
                {{ traceStore.errorCount() }} errori
              </span>
            }
          </div>

          <div class="flex items-center gap-2">
            <button
              type="button"
              (click)="traceStore.clear()"
              class="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Pulisci
            </button>
            <button
              type="button"
              (click)="traceStore.close()"
              aria-label="Chiudi HTTP Inspector"
              class="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Chiudi
            </button>
          </div>
        </div>

        <div class="mx-auto grid max-w-7xl grid-cols-1 md:grid-cols-12 h-72">
          <div class="md:col-span-5 overflow-y-auto border-b md:border-b-0 md:border-r border-slate-200 divide-y divide-slate-100">
            @if (traceStore.entries().length === 0) {
              <div class="p-6 text-sm text-slate-500">
                Nessuna chiamata REST registrata finora. Interagisci con l’app per ispezionare il traffico HTTP.
              </div>
            } @else {
              @for (entry of traceStore.entries(); track entry.id) {
                <button
                  type="button"
                  (click)="traceStore.select(entry.id)"
                  class="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left text-xs transition-colors hover:bg-slate-50 cursor-pointer"
                  [class.bg-teal-50]="traceStore.selectedEntry()?.id === entry.id"
                >
                  <span class="flex min-w-0 items-center gap-2">
                    <span class="font-mono font-semibold text-slate-800 w-12 shrink-0">
                      {{ entry.method }}
                    </span>
                    <span class="truncate font-mono text-slate-600">{{ entry.url }}</span>
                  </span>
                  <span class="flex shrink-0 items-center gap-2 font-mono tabular-nums">
                    <span
                      class="font-semibold"
                      [class.text-emerald-700]="entry.ok"
                      [class.text-rose-700]="!entry.ok"
                    >
                      {{ entry.status || 'ERR' }}
                    </span>
                    <span class="text-slate-400">{{ entry.durationMs }}ms</span>
                  </span>
                </button>
              }
            }
          </div>

          <div class="md:col-span-7 overflow-y-auto p-4 bg-slate-50/60">
            @if (traceStore.selectedEntry(); as active) {
              <div class="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-slate-600">
                <span class="font-semibold text-slate-900">{{ active.method }} {{ active.url }}</span>
                <span>·</span>
                <span [class.text-emerald-700]="active.ok" [class.text-rose-700]="!active.ok">
                  HTTP {{ active.status }}
                </span>
                <span>·</span>
                <span class="tabular-nums">{{ active.durationMs }} ms</span>
              </div>

              <div class="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <div>
                  <p class="mb-1 text-xs font-medium text-slate-500">Request Body</p>
                  <pre class="overflow-x-auto rounded-lg border border-slate-200 bg-white p-3 font-mono text-xs text-slate-800 max-h-44">{{ formatJson(active.requestBody) }}</pre>
                </div>
                <div>
                  <p class="mb-1 text-xs font-medium text-slate-500">Response Body</p>
                  <pre class="overflow-x-auto rounded-lg border border-slate-200 bg-white p-3 font-mono text-xs text-slate-800 max-h-44">{{ formatJson(active.responseBody) }}</pre>
                </div>
              </div>
            } @else {
              <p class="text-sm text-slate-500">Seleziona una richiesta per visualizzare request e response JSON.</p>
            }
          </div>
        </div>
      </section>
    }
  `,
})
export class HttpInspectorComponent {
  readonly traceStore = inject(HttpTraceStore);

  formatJson(data: unknown): string {
    if (data === null || data === undefined) {
      return '—';
    }
    try {
      return JSON.stringify(data, null, 2);
    } catch {
      return String(data);
    }
  }
}

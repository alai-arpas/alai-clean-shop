import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { LearningFacade } from '../application/facades/learning.facade';
import {
  C4Boundary,
  C4Node,
  C4NodeKind,
  computeEdgeGeometry,
} from '../domain/c4-diagram.model';

@Component({
  selector: 'app-c4-canvas',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-4">
      <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div role="tablist" aria-label="Livelli diagramma C4" class="flex flex-wrap gap-1.5">
          @for (diagram of facade.diagrams; track diagram.id) {
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="facade.activeDiagramId() === diagram.id"
              (click)="selectLevel(diagram.id)"
              class="rounded-lg px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer"
              [class.bg-slate-900]="facade.activeDiagramId() === diagram.id"
              [class.text-white]="facade.activeDiagramId() === diagram.id"
              [class.bg-white]="facade.activeDiagramId() !== diagram.id"
              [class.text-slate-700]="facade.activeDiagramId() !== diagram.id"
              [class.border]="facade.activeDiagramId() !== diagram.id"
              [class.border-slate-200]="facade.activeDiagramId() !== diagram.id"
            >
              {{ diagram.shortLabel }}
            </button>
          }
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            (click)="zoomOut()"
            aria-label="Riduci zoom diagramma"
            class="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            −
          </button>
          <span class="min-w-[3.5rem] text-center font-mono text-xs text-slate-600 tabular-nums">
            {{ zoomPercent() }}%
          </span>
          <button
            type="button"
            (click)="zoomIn()"
            aria-label="Aumenta zoom diagramma"
            class="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            +
          </button>
          <button
            type="button"
            (click)="resetViewport()"
            class="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Adatta vista
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div class="xl:col-span-8 flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div class="border-b border-slate-100 px-5 py-3.5">
            <h2 class="font-display text-base font-bold text-slate-900">
              {{ facade.activeDiagram().title }}
            </h2>
            <p class="mt-0.5 text-xs text-slate-600">
              {{ facade.activeDiagram().subtitle }}
            </p>
          </div>

          <div
            class="relative h-[520px] sm:h-[580px] w-full overflow-hidden bg-slate-50/70 select-none touch-none"
            [class.cursor-grab]="!dragging()"
            [class.cursor-grabbing]="dragging()"
            (pointerdown)="onPointerDown($event)"
            (pointermove)="onPointerMove($event)"
            (pointerup)="onPointerUp($event)"
            (pointercancel)="onPointerUp($event)"
            (wheel)="onWheel($event)"
          >
            <svg
              class="h-full w-full"
              [attr.viewBox]="'0 0 ' + facade.activeDiagram().viewBoxWidth + ' ' + facade.activeDiagram().viewBoxHeight"
              preserveAspectRatio="xMidYMid meet"
              role="img"
              [attr.aria-label]="facade.activeDiagram().title"
            >
              <defs>
                <pattern id="c4-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                  <circle cx="1.5" cy="1.5" r="1" fill="#cbd5e1" opacity="0.55" />
                </pattern>
                <marker
                  id="arrow-solid"
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
                </marker>
                <marker
                  id="arrow-accent"
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#0f766e" />
                </marker>
              </defs>

              <rect width="100%" height="100%" fill="url(#c4-grid)" />

              <g [attr.transform]="viewportTransform()">
                @for (boundary of facade.activeDiagram().boundaries; track boundary.id) {
                  <g>
                    <rect
                      [attr.x]="boundary.x"
                      [attr.y]="boundary.y"
                      [attr.width]="boundary.width"
                      [attr.height]="boundary.height"
                      rx="16"
                      [attr.fill]="boundaryFill(boundary)"
                      [attr.stroke]="boundaryStroke(boundary)"
                      stroke-width="1.5"
                      stroke-dasharray="6 5"
                    />
                    <text
                      [attr.x]="boundary.x + 14"
                      [attr.y]="boundary.y + 22"
                      class="font-display text-[12px] font-bold"
                      fill="#0f172a"
                    >
                      {{ boundary.label }}
                    </text>
                    <text
                      [attr.x]="boundary.x + 14"
                      [attr.y]="boundary.y + 37"
                      class="font-mono text-[10px]"
                      fill="#64748b"
                    >
                      {{ boundary.subtitle }}
                    </text>
                  </g>
                }

                @for (edge of renderedEdges(); track edge.id) {
                  <g>
                    <path
                      [attr.d]="edge.path"
                      fill="none"
                      [attr.stroke]="edge.highlighted ? '#0f766e' : '#64748b'"
                      [attr.stroke-width]="edge.highlighted ? 2.4 : 1.6"
                      [attr.stroke-dasharray]="edge.dashed ? '6 4' : null"
                      [attr.marker-end]="edge.highlighted ? 'url(#arrow-accent)' : 'url(#arrow-solid)'"
                    />
                    <rect
                      [attr.x]="edge.labelX - edge.badgeWidth / 2"
                      [attr.y]="edge.labelY - 12"
                      [attr.width]="edge.badgeWidth"
                      height="22"
                      rx="6"
                      fill="#ffffff"
                      [attr.stroke]="edge.highlighted ? '#0f766e' : '#cbd5e1'"
                      stroke-width="1"
                    />
                    <text
                      [attr.x]="edge.labelX"
                      [attr.y]="edge.labelY + 2"
                      text-anchor="middle"
                      class="font-sans text-[10.5px] font-semibold"
                      [attr.fill]="edge.highlighted ? '#0f766e' : '#334155'"
                    >
                      {{ edge.label }}
                    </text>
                  </g>
                }

                @for (node of facade.activeDiagram().nodes; track node.id) {
                  <foreignObject
                    [attr.x]="node.x"
                    [attr.y]="node.y"
                    [attr.width]="node.width"
                    [attr.height]="node.height"
                  >
                    <button
                      xmlns="http://www.w3.org/1999/xhtml"
                      type="button"
                      (pointerdown)="$event.stopPropagation()"
                      (click)="facade.selectNode(node.id)"
                      (dblclick)="node.drillDownTo ? selectLevel(node.drillDownTo) : null"
                      [attr.aria-label]="'Seleziona nodo ' + node.title"
                      class="flex h-full w-full flex-col justify-between rounded-xl border bg-white p-3 text-left transition-all cursor-pointer overflow-hidden"
                      [class]="nodeCardClasses(node)"
                    >
                      <div>
                        <div class="flex items-center justify-between gap-1.5">
                          <span class="truncate font-mono text-[10px] font-semibold uppercase tracking-wide" [class]="nodeAccentText(node.kind)">
                            {{ node.stereotype }}
                          </span>
                          @if (node.drillDownTo) {
                            <span class="whitespace-nowrap shrink-0 font-mono text-[10px] font-semibold text-teal-700">
                              Esplora →
                            </span>
                          }
                        </div>
                        <p class="mt-1 font-display text-[13px] font-bold leading-snug text-slate-900">
                          {{ node.title }}
                        </p>
                        <p class="mt-0.5 font-mono text-[10px] text-slate-500 truncate">
                          {{ node.technology }}
                        </p>
                      </div>
                      <p class="text-[11px] leading-snug text-slate-600 line-clamp-2">
                        {{ node.summary }}
                      </p>
                    </button>
                  </foreignObject>
                }
              </g>
            </svg>

            <p class="pointer-events-none absolute bottom-3 left-4 text-[11px] text-slate-500 bg-white/90 px-2.5 py-1 rounded-md border border-slate-200">
              Trascina per spostare · Rotella o +/− per zoom · Clicca un blocco per ispezionare codice e relazioni
            </p>
          </div>
        </div>

        <aside
          aria-label="Dettaglio componente selezionato"
          class="xl:col-span-4 flex flex-col rounded-2xl border border-slate-200 bg-white p-5"
        >
          @if (facade.selectedNode(); as node) {
            <div class="border-b border-slate-100 pb-4">
              <p class="font-mono text-xs font-semibold uppercase tracking-wide" [class]="nodeAccentText(node.kind)">
                {{ node.stereotype }}
              </p>
              <h3 class="mt-1 font-display text-xl font-bold text-slate-900">
                {{ node.title }}
              </h3>
              <p class="mt-1 font-mono text-xs text-slate-500">
                {{ node.technology }}
              </p>
            </div>

            <div class="mt-4 flex-1 space-y-5">
              <p class="text-sm leading-relaxed text-slate-700">
                {{ node.details }}
              </p>

              @if (node.drillDownTo) {
                <div>
                  <button
                    type="button"
                    (click)="selectLevel(node.drillDownTo)"
                    class="w-full rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 cursor-pointer"
                  >
                    Esplora interno ({{ levelLabel(node.drillDownTo) }}) →
                  </button>
                </div>
              }

              @if (node.sourceFiles && node.sourceFiles.length > 0) {
                <div>
                  <h4 class="font-display text-xs font-semibold uppercase tracking-wide text-slate-500">
                    File Sorgente Collegati
                  </h4>
                  <div class="mt-2 space-y-2">
                    @for (filePath of node.sourceFiles; track filePath) {
                      <button
                        type="button"
                        (click)="facade.openSourceFile(filePath)"
                        class="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-left font-mono text-xs text-slate-800 transition-colors hover:border-teal-300 hover:bg-teal-50/60 hover:text-teal-900 cursor-pointer"
                      >
                        <span class="truncate">{{ filePath }}</span>
                        <span class="shrink-0 font-sans font-semibold text-teal-700">Apri</span>
                      </button>
                    }
                  </div>
                </div>
              }

              @if (node.docPath) {
                <div>
                  <button
                    type="button"
                    (click)="facade.openDoc(node.docPath)"
                    class="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Leggi scheda di approfondimento →
                  </button>
                </div>
              }

              @if (relatedEdges().length > 0) {
                <div>
                  <h4 class="font-display text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Relazioni nel Diagramma
                  </h4>
                  <ul class="mt-2 space-y-1.5 text-xs text-slate-600">
                    @for (rel of relatedEdges(); track rel.id) {
                      <li class="rounded-lg border border-slate-100 bg-slate-50/50 px-3 py-2">
                        <span class="font-semibold text-slate-900">{{ rel.fromTitle }}</span>
                        <span class="mx-1.5 text-teal-700">→ {{ rel.label }} →</span>
                        <span class="font-semibold text-slate-900">{{ rel.toTitle }}</span>
                        @if (rel.protocol) {
                          <span class="ml-1.5 font-mono text-[11px] text-slate-400">({{ rel.protocol }})</span>
                        }
                      </li>
                    }
                  </ul>
                </div>
              }
            </div>
          }
        </aside>
      </div>
    </div>
  `,
})
export class C4CanvasComponent {
  readonly facade = inject(LearningFacade);

  private readonly _scale = signal(1);
  private readonly _panX = signal(0);
  private readonly _panY = signal(0);
  readonly dragging = signal(false);

  private dragStartX = 0;
  private dragStartY = 0;
  private startPanX = 0;
  private startPanY = 0;

  readonly zoomPercent = computed(() => Math.round(this._scale() * 100));

  readonly viewportTransform = computed(
    () => `translate(${this._panX()} ${this._panY()}) scale(${this._scale()})`,
  );

  readonly renderedEdges = computed(() => {
    const diagram = this.facade.activeDiagram();
    const selectedId = this.facade.selectedNode()?.id;
    const nodeMap = new Map(diagram.nodes.map((n) => [n.id, n]));

    return diagram.edges
      .map((edge) => {
        const source = nodeMap.get(edge.from);
        const target = nodeMap.get(edge.to);
        if (!source || !target) return null;
        const geom = computeEdgeGeometry(source, target, edge.curveOffset ?? 0);
        const badgeWidth = Math.max(82, edge.label.length * 6.8 + 18);
        return {
          ...edge,
          ...geom,
          badgeWidth,
          highlighted: edge.from === selectedId || edge.to === selectedId,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);
  });

  readonly relatedEdges = computed(() => {
    const diagram = this.facade.activeDiagram();
    const selectedId = this.facade.selectedNode()?.id;
    if (!selectedId) return [];
    const nodeMap = new Map(diagram.nodes.map((n) => [n.id, n.title]));
    return diagram.edges
      .filter((e) => e.from === selectedId || e.to === selectedId)
      .map((e) => ({
        id: e.id,
        label: e.label,
        protocol: e.protocol,
        fromTitle: nodeMap.get(e.from) ?? e.from,
        toTitle: nodeMap.get(e.to) ?? e.to,
      }));
  });

  selectLevel(id: typeof this.facade.diagrams[number]['id']): void {
    this.facade.selectDiagram(id);
    this.resetViewport();
  }

  levelLabel(id: string): string {
    return this.facade.diagrams.find((d) => d.id === id)?.shortLabel ?? id;
  }

  zoomIn(): void {
    this._scale.update((s) => Math.min(2.2, Number((s + 0.15).toFixed(2))));
  }

  zoomOut(): void {
    this._scale.update((s) => Math.max(0.6, Number((s - 0.15).toFixed(2))));
  }

  resetViewport(): void {
    this._scale.set(1);
    this._panX.set(0);
    this._panY.set(0);
  }

  onWheel(event: WheelEvent): void {
    event.preventDefault();
    const delta = event.deltaY < 0 ? 0.1 : -0.1;
    this._scale.update((s) =>
      Math.max(0.6, Math.min(2.2, Number((s + delta).toFixed(2)))),
    );
  }

  onPointerDown(event: PointerEvent): void {
    this.dragging.set(true);
    this.dragStartX = event.clientX;
    this.dragStartY = event.clientY;
    this.startPanX = this._panX();
    this.startPanY = this._panY();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  }

  onPointerMove(event: PointerEvent): void {
    if (!this.dragging()) return;
    const dx = event.clientX - this.dragStartX;
    const dy = event.clientY - this.dragStartY;
    this._panX.set(Math.round(this.startPanX + dx));
    this._panY.set(Math.round(this.startPanY + dy));
  }

  onPointerUp(event: PointerEvent): void {
    if (!this.dragging()) return;
    this.dragging.set(false);
    try {
      (event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId);
    } catch {
      // Ignore if pointer capture already released
    }
  }

  boundaryFill(boundary: C4Boundary): string {
    switch (boundary.tone) {
      case 'teal':
        return '#f0fdfa';
      case 'sky':
        return '#f0f9ff';
      case 'amber':
        return '#fffbeb';
      default:
        return '#f8fafc';
    }
  }

  boundaryStroke(boundary: C4Boundary): string {
    switch (boundary.tone) {
      case 'teal':
        return '#99f6e4';
      case 'sky':
        return '#bae6fd';
      case 'amber':
        return '#fde68a';
      default:
        return '#cbd5e1';
    }
  }

  nodeCardClasses(node: C4Node): string {
    const selected = this.facade.selectedNode()?.id === node.id;
    const borderClass = selected
      ? 'border-teal-600 ring-2 ring-teal-600/20 shadow-md'
      : 'border-slate-200 hover:border-slate-400 shadow-xs';
    return `${borderClass} ${this.nodeTopStripe(node.kind)}`;
  }

  private nodeTopStripe(kind: C4NodeKind): string {
    switch (kind) {
      case 'domain':
      case 'system':
        return 'border-t-[3px] border-t-teal-600';
      case 'container':
      case 'application':
        return 'border-t-[3px] border-t-sky-600';
      case 'infrastructure':
      case 'database':
        return 'border-t-[3px] border-t-amber-600';
      case 'event':
        return 'border-t-[3px] border-t-emerald-600';
      case 'state':
        return 'border-t-[3px] border-t-indigo-600';
      default:
        return 'border-t-[3px] border-t-slate-700';
    }
  }

  nodeAccentText(kind: C4NodeKind): string {
    switch (kind) {
      case 'domain':
      case 'system':
        return 'text-teal-700';
      case 'container':
      case 'application':
        return 'text-sky-700';
      case 'infrastructure':
      case 'database':
        return 'text-amber-700';
      case 'event':
        return 'text-emerald-700';
      case 'state':
        return 'text-indigo-700';
      default:
        return 'text-slate-600';
    }
  }
}

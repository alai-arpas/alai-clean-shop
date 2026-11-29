import { Injectable, computed, signal } from '@angular/core';

export interface HttpTraceEntry {
  readonly id: string;
  readonly timestamp: string;
  readonly method: string;
  readonly url: string;
  readonly status: number;
  readonly ok: boolean;
  readonly durationMs: number;
  readonly requestBody: unknown;
  readonly responseBody: unknown;
}

@Injectable({ providedIn: 'root' })
export class HttpTraceStore {
  private readonly _entries = signal<HttpTraceEntry[]>([]);
  private readonly _isOpen = signal(false);
  private readonly _selectedId = signal<string | null>(null);

  readonly entries = this._entries.asReadonly();
  readonly isOpen = this._isOpen.asReadonly();
  readonly count = computed(() => this._entries().length);
  readonly errorCount = computed(
    () => this._entries().filter((entry) => !entry.ok).length,
  );
  readonly selectedEntry = computed(() => {
    const id = this._selectedId();
    const list = this._entries();
    if (!id) return list[0] ?? null;
    return list.find((item) => item.id === id) ?? list[0] ?? null;
  });

  record(entry: Omit<HttpTraceEntry, 'id' | 'timestamp'>): void {
    const fullEntry: HttpTraceEntry = {
      ...entry,
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
    };
    this._entries.update((current) => [fullEntry, ...current].slice(0, 60));
    this._selectedId.set(fullEntry.id);
  }

  toggle(): void {
    this._isOpen.update((open) => !open);
  }

  open(): void {
    this._isOpen.set(true);
  }

  close(): void {
    this._isOpen.set(false);
  }

  select(id: string): void {
    this._selectedId.set(id);
  }

  clear(): void {
    this._entries.set([]);
    this._selectedId.set(null);
  }
}

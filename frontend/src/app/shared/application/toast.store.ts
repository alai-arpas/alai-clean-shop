import { Injectable, signal } from '@angular/core';

export type ToastTone = 'success' | 'error' | 'info';

export interface ToastMessage {
  readonly id: string;
  readonly tone: ToastTone;
  readonly title: string;
  readonly detail?: string;
}

@Injectable({ providedIn: 'root' })
export class ToastStore {
  private readonly _messages = signal<ToastMessage[]>([]);
  readonly messages = this._messages.asReadonly();

  show(tone: ToastTone, title: string, detail?: string): void {
    const id = crypto.randomUUID();
    this._messages.update((items) => [{ id, tone, title, detail }, ...items].slice(0, 4));
    setTimeout(() => this.dismiss(id), tone === 'error' ? 6000 : 4000);
  }

  dismiss(id: string): void {
    this._messages.update((items) => items.filter((item) => item.id !== id));
  }
}

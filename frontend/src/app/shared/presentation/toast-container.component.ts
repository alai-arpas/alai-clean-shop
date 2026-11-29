import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastStore } from '../application/toast.store';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      aria-live="polite"
      class="pointer-events-none fixed top-20 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
    >
      @for (toast of toastStore.messages(); track toast.id) {
        <div
          role="status"
          class="pointer-events-auto flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-lg"
        >
          <div class="min-w-0">
            <p
              class="text-sm font-semibold"
              [class.text-emerald-700]="toast.tone === 'success'"
              [class.text-rose-700]="toast.tone === 'error'"
              [class.text-slate-900]="toast.tone === 'info'"
            >
              {{ toast.title }}
            </p>
            @if (toast.detail) {
              <p class="mt-0.5 text-xs text-slate-600 break-words">{{ toast.detail }}</p>
            }
          </div>
          <button
            type="button"
            (click)="toastStore.dismiss(toast.id)"
            [attr.aria-label]="'Chiudi notifica ' + toast.title"
            class="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            ✕
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  readonly toastStore = inject(ToastStore);
}

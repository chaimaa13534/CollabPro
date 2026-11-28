import { Component, computed, inject } from '@angular/core';
import { NgIconComponent } from '@ng-icons/core';
import { ToastKind } from './toast.service';
import { ToastService } from './toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [NgIconComponent],
  template: `
    <div class="pointer-events-none fixed top-4 right-4 z-[100] flex w-full max-w-sm flex-col gap-2.5">
      @for (t of toast.toasts(); track t.id) {
        <div
          class="pointer-events-auto flex items-start gap-3 rounded-xl border border-border border-l-4 bg-surface px-4 py-3 shadow-pop animate-slide-in"
          [style.border-left-color]="accent(t.kind)"
          role="status"
        >
          <ng-icon [name]="icon(t.kind)" size="18" [class]="accentText(t.kind)"></ng-icon>
          <p class="flex-1 text-sm font-medium leading-snug text-foreground">{{ t.message }}</p>
          <button
            type="button"
            class="cp-btn-icon h-7 w-7"
            (click)="toast.dismiss(t.id)"
            aria-label="Fermer la notification"
          >
            <ng-icon name="lucideX" size="15"></ng-icon>
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastComponent {
  readonly toast = inject(ToastService);

  icon(kind: ToastKind): string {
    return kind === 'success' ? 'lucideCircleCheck' : kind === 'error' ? 'lucideCircleAlert' : 'lucideInfo';
  }

  accent(kind: ToastKind): string {
    return kind === 'success' ? 'rgb(var(--success))' : kind === 'error' ? 'rgb(var(--danger))' : 'rgb(var(--ring))';
  }

  accentText(kind: ToastKind): string {
    return kind === 'success' ? 'text-success' : kind === 'error' ? 'text-danger' : 'text-brand-600 dark:text-brand-400';
  }
}

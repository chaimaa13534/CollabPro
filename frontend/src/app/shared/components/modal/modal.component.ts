import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NgIconComponent } from '@ng-icons/core';

/**
 * Lightweight modal dialog. The host owns the {@code open} signal and renders
 * the body (a form, a confirmation…) through content projection. Clicking the
 * backdrop or the close button emits {@code close}; ESC is not wired so the
 * host stays in control of its own validation flow.
 */
@Component({
    selector: 'app-modal',
    standalone: true,
    imports: [NgIconComponent],
    template: `
    @if (open) {
      <div
        class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm animate-fade-in sm:p-6"
        (click)="backdrop.emit()"
      >
        <div
          class="cp-card my-8 w-full max-w-lg animate-scale-in"
          role="dialog"
          aria-modal="true"
          (click)="$event.stopPropagation()"
        >
          <div class="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 class="text-base font-semibold tracking-tight text-foreground">{{ title }}</h2>
            <button class="cp-btn-icon h-8 w-8" (click)="close.emit()" aria-label="Fermer">
              <ng-icon name="lucideX" size="18"></ng-icon>
            </button>
          </div>
          <div class="px-5 py-4">
            <ng-content></ng-content>
          </div>
        </div>
      </div>
    }
  `,
})
export class ModalComponent {
    @Input() open = false;
    @Input() title = '';
    @Output() close = new EventEmitter<void>();
    /** Fired when the backdrop is clicked — host decides whether to close. */
    @Output() backdrop = new EventEmitter<void>();
}
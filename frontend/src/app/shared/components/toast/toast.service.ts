import { Injectable, signal } from '@angular/core';

export type ToastKind = 'success' | 'error' | 'info';

export interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
}

/** Tiny global toast notification store, signal-based. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private seq = 0;

  show(message: string, kind: ToastKind = 'info', ttl = 4000): void {
    const id = ++this.seq;
    this.toasts.update((list) => [...list, { id, kind, message }]);
    if (ttl > 0) {
      setTimeout(() => this.dismiss(id), ttl);
    }
  }

  success(message: string, ttl = 4000): void {
    this.show(message, 'success', ttl);
  }

  error(message: string, ttl = 6000): void {
    this.show(message, 'error', ttl);
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }
}

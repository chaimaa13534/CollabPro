import { Component, computed, input } from '@angular/core';
import { NgIconComponent } from '@ng-icons/core';

export type StatTone = 'brand' | 'success' | 'warning' | 'danger' | 'neutral';

/** Reusable KPI card. Displays a real value (no fabricated metrics). */
@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [NgIconComponent],
  template: `
    <div class="cp-card cp-card-hover animate-fade-in-up p-5">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <p class="text-sm font-medium text-muted-fg">{{ label() }}</p>
          <p class="mt-2 text-2xl font-bold tracking-tight text-foreground">{{ value() }}</p>
          @if (hint()) {
            <p class="mt-1 truncate text-xs text-muted-fg">{{ hint() }}</p>
          }
        </div>
        <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" [class]="wrap()">
          <ng-icon [name]="icon()" size="20"></ng-icon>
        </span>
      </div>
    </div>
  `,
})
export class StatCardComponent {
  readonly label = input('');
  readonly value = input<string | number>('');
  readonly hint = input('');
  readonly icon = input('lucideActivity');
  readonly tone = input<StatTone>('brand');

  protected wrap = computed(() => {
    switch (this.tone()) {
      case 'success': return 'bg-success/10 text-success';
      case 'warning': return 'bg-warning/10 text-warning';
      case 'danger':  return 'bg-danger/10 text-danger';
      case 'neutral': return 'bg-surface-2 text-muted-fg';
      default:        return 'bg-brand-600/10 text-brand-700 dark:text-brand-300';
    }
  });
}

import { Component, computed, input } from '@angular/core';
import { NgIconComponent } from '@ng-icons/core';

export interface DonutSegment {
  label: string;
  value: number;
  /** Optional CSS color; otherwise assigned from the built-in palette. */
  color?: string;
}

/**
 * Lightweight SVG donut chart — no external chart dependency.
 * Renders the provided segments (real data only) plus a legend. Shows an
 * empty state when the total is zero.
 */
@Component({
  selector: 'app-donut-chart',
  standalone: true,
  imports: [NgIconComponent],
  template: `
    <div class="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:gap-8">
      <!-- Donut -->
      <div class="relative shrink-0" [style.width.px]="size()" [style.height.px]="size()">
        @if (total() > 0) {
          <svg [attr.width]="size()" [attr.height]="size()" [attr.viewBox]="'0 0 ' + size() + ' ' + size()" class="block">
            <!-- Track -->
            <circle
              [attr.cx]="half()" [attr.cy]="half()" [attr.r]="radius()"
              fill="none" [style.stroke]="'rgb(var(--muted))'" [attr.stroke-width]="thickness()"
            />
            <!-- Segments -->
            <g [attr.transform]="'rotate(-90 ' + half() + ' ' + half() + ')'">
              @for (arc of arcs(); track arc.label) {
                <circle
                  [attr.cx]="half()" [attr.cy]="half()" [attr.r]="radius()"
                  fill="none" [attr.stroke]="arc.color"
                  [attr.stroke-width]="thickness()"
                  [attr.stroke-dasharray]="arc.dash + ' ' + (circumference() - arc.dash)"
                  [attr.stroke-dashoffset]="arc.offset"
                  stroke-linecap="butt"
                  class="transition-all duration-500"
                />
              }
            </g>
          </svg>
        } @else {
          <div class="flex h-full w-full items-center justify-center rounded-full border-dashed border-border" [style.borderWidth.px]="thickness()">
            <ng-icon name="lucideInbox" size="22" class="text-muted-fg"></ng-icon>
          </div>
        }

        <!-- Center label -->
        <div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          @if (centerValue()) {
            <span class="text-2xl font-bold tracking-tight text-foreground">{{ centerValue() }}</span>
          }
          @if (centerLabel()) {
            <span class="mt-0.5 text-xs font-medium text-muted-fg">{{ centerLabel() }}</span>
          }
        </div>
      </div>

      <!-- Legend -->
      <ul class="w-full min-w-0 flex-1 space-y-2.5">
        @for (arc of legend(); track arc.label) {
          <li class="flex items-center gap-3 text-sm">
            <span class="h-2.5 w-2.5 shrink-0 rounded-full" [style.background]="arc.color"></span>
            <span class="min-w-0 flex-1 truncate text-foreground/90">{{ arc.label }}</span>
            <span class="font-semibold tabular-nums text-foreground">{{ arc.value }}</span>
            <span class="w-10 text-right tabular-nums text-xs text-muted-fg">{{ arc.pct }}%</span>
          </li>
        }
        @if (total() === 0) {
          <li class="text-sm text-muted-fg">{{ emptyHint() }}</li>
        }
      </ul>
    </div>
  `,
})
export class DonutChartComponent {
  readonly segments = input<DonutSegment[]>([]);
  readonly size = input(180);
  readonly thickness = input(22);
  readonly centerValue = input<string | number>('');
  readonly centerLabel = input('');
  readonly emptyHint = input('Aucune donnée à afficher.');

  private readonly palette = [
    '#4f46e5', '#0ea5e9', '#10b981', '#f59e0b',
    '#ec4899', '#8b5cf6', '#ef4444', '#14b8a6',
  ];

  readonly half = computed(() => this.size() / 2);
  readonly radius = computed(() => (this.size() - this.thickness()) / 2);
  readonly circumference = computed(() => 2 * Math.PI * this.radius());
  readonly total = computed(() => this.segments().reduce((s, x) => s + Math.max(x.value, 0), 0));

  /** Segments with dash length, offset and resolved color. */
  readonly arcs = computed(() => {
    const segs = this.segments();
    const total = this.total();
    const C = this.circumference();
    if (total <= 0 || C <= 0) return [];

    const gap = segs.length > 1 ? 2 : 0; // small visual separator between segments
    let acc = 0;
    return segs.map((s, i) => {
      const frac = Math.max(s.value, 0) / total;
      const dash = Math.max(frac * C - gap, 0.001);
      const arc = {
        label: s.label,
        value: s.value,
        color: s.color || this.palette[i % this.palette.length],
        dash: this.round(dash),
        offset: this.round(-acc * C),
        pct: Math.round(frac * 100),
      };
      acc += frac;
      return arc;
    });
  });

  /** Legend rows (same data, kept separate for template clarity). */
  readonly legend = computed(() => this.arcs());

  private round(n: number): number {
    return Math.round(n * 100) / 100;
  }
}

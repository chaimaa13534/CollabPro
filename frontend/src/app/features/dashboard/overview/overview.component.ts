import { Component, computed, inject, signal } from '@angular/core';
import { NgIconComponent } from '@ng-icons/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';
import { DonutChartComponent, DonutSegment } from '../../../shared/components/donut-chart/donut-chart.component';

@Component({
  selector: 'app-overview',
  standalone: true,
  imports: [NgIconComponent, RouterLink, PageHeaderComponent, StatCardComponent, DonutChartComponent],
  template: `
    <section class="animate-fade-in space-y-6">
      <app-page-header
        title="Vue d’ensemble"
        [subtitle]="auth.currentUser() ? 'Bonjour, ' + auth.currentUser()?.firstName + ' — voici votre espace.' : 'Chargement de votre espace…'"
      >
        <button class="cp-btn-ghost" (click)="refresh()" [disabled]="loading()">
          <ng-icon name="lucideRefreshCw" size="16" [class.animate-spin]="loading()"></ng-icon>
          <span class="hidden sm:inline">Rafraîchir</span>
        </button>
      </app-page-header>

      @if (auth.currentUser(); as u) {
        <!-- KPI cards (real data from the authenticated profile) -->
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <app-stat-card label="Rôles" [value]="u.roles.length" hint="Rôles attribués" icon="lucideShield" tone="brand" />
          <app-stat-card label="Permissions" [value]="u.permissions.length" hint="Capacités effectives" icon="lucideKeyRound" tone="success" />
          <app-stat-card label="Statut" [value]="u.enabled ? 'Actif' : 'Inactif'" hint="Compte" [icon]="u.enabled ? 'lucideCircleCheck' : 'lucideCircleX'" [tone]="u.enabled ? 'success' : 'danger'" />
          <app-stat-card label="Membre depuis" [value]="memberSince(u.createdAt)" hint="Date de création" icon="lucideCalendarDays" tone="neutral" />
        </div>

        <!-- Charts + summary -->
        <div class="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <!-- Permissions donut (real, grouped by category) -->
          <div class="cp-card p-6 lg:col-span-2">
            <div class="flex items-center justify-between">
              <div>
                <h2 class="text-base font-semibold text-foreground">Répartition des permissions</h2>
                <p class="mt-0.5 text-sm text-muted-fg">Groupées par domaine (préfixe).</p>
              </div>
              <span class="cp-badge-brand">
                <ng-icon name="lucideKeyRound" size="13"></ng-icon>{{ u.permissions.length }}
              </span>
            </div>
            <div class="mt-6">
              <app-donut-chart
                [segments]="segments()"
                [centerValue]="u.permissions.length"
                centerLabel="permissions"
                [emptyHint]="u.permissions.length === 0 ? 'Aucune permission attribuée pour le moment.' : ''"
              />
            </div>
          </div>

          <!-- Account summary -->
          <div class="cp-card p-6">
            <h2 class="text-base font-semibold text-foreground">Votre compte</h2>
            <p class="mt-0.5 text-sm text-muted-fg">Informations de session.</p>
            <dl class="mt-5 space-y-3.5 text-sm">
              <div class="flex items-center justify-between gap-3">
                <dt class="flex items-center gap-2 text-muted-fg"><ng-icon name="lucideHash" size="14"></ng-icon>Identifiant</dt>
                <dd class="font-semibold text-foreground">#{{ u.id }}</dd>
              </div>
              <div class="flex items-center justify-between gap-3">
                <dt class="flex items-center gap-2 text-muted-fg"><ng-icon name="lucideMail" size="14"></ng-icon>E-mail</dt>
                <dd class="max-w-[55%] truncate font-medium text-foreground" [title]="u.email">{{ u.email }}</dd>
              </div>
              <div class="flex items-center justify-between gap-3">
                <dt class="flex items-center gap-2 text-muted-fg"><ng-icon name="lucideCalendar" size="14"></ng-icon>Inscrit le</dt>
                <dd class="font-medium text-foreground">{{ memberSince(u.createdAt) }}</dd>
              </div>
              <div class="flex items-center justify-between gap-3">
                <dt class="flex items-center gap-2 text-muted-fg"><ng-icon name="lucideCircleCheck" size="14"></ng-icon>Statut</dt>
                <dd>
                  <span [class]="u.enabled ? 'cp-badge-success' : 'cp-badge-danger'">
                    <span class="h-1.5 w-1.5 rounded-full" [class]="u.enabled ? 'bg-success' : 'bg-danger'"></span>
                    {{ u.enabled ? 'Actif' : 'Inactif' }}
                  </span>
                </dd>
              </div>
            </dl>
            <div class="mt-5 border-t border-border pt-4">
              <p class="mb-2 text-xs font-medium text-muted-fg">Rôles</p>
              <div class="flex flex-wrap gap-1.5">
                @for (role of u.roles; track role) {
                  <span class="cp-badge-brand"><ng-icon name="lucideShieldCheck" size="12"></ng-icon>{{ role }}</span>
                }
                @if (u.roles.length === 0) {
                  <span class="text-sm text-muted-fg">Aucun rôle.</span>
                }
              </div>
            </div>
          </div>
        </div>

        <!-- Quick links -->
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <a routerLink="/dashboard/profile" class="cp-card cp-card-hover group flex items-center gap-4 p-5">
            <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-600/10 text-brand-700 dark:text-brand-300"><ng-icon name="lucideUserRound" size="20"></ng-icon></span>
            <div class="min-w-0">
              <p class="font-semibold text-foreground">Mon profil</p>
              <p class="truncate text-sm text-muted-fg">Rôles, permissions et informations</p>
            </div>
            <ng-icon name="lucideArrowUpRight" size="18" class="ml-auto text-muted-fg/50 transition group-hover:text-brand-600"></ng-icon>
          </a>
          <a routerLink="/dashboard/users" class="cp-card cp-card-hover group flex items-center gap-4 p-5">
            <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-success/10 text-success"><ng-icon name="lucideUsers" size="20"></ng-icon></span>
            <div class="min-w-0">
              <p class="font-semibold text-foreground">Utilisateurs</p>
              <p class="truncate text-sm text-muted-fg">Annuaire des membres</p>
            </div>
            <ng-icon name="lucideArrowUpRight" size="18" class="ml-auto text-muted-fg/50 transition group-hover:text-brand-600"></ng-icon>
          </a>
          <a routerLink="/dashboard/settings" class="cp-card cp-card-hover group flex items-center gap-4 p-5">
            <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-warning/10 text-warning"><ng-icon name="lucideSettings" size="20"></ng-icon></span>
            <div class="min-w-0">
              <p class="font-semibold text-foreground">Paramètres</p>
              <p class="truncate text-sm text-muted-fg">Thème et préférences</p>
            </div>
            <ng-icon name="lucideArrowUpRight" size="18" class="ml-auto text-muted-fg/50 transition group-hover:text-brand-600"></ng-icon>
          </a>
        </div>
      } @else {
        <!-- Loading skeletons -->
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          @for (i of [0,1,2,3]; track i) {
            <div class="cp-card p-5">
              <div class="cp-skeleton h-4 w-24"></div>
              <div class="cp-skeleton mt-3 h-8 w-16"></div>
              <div class="cp-skeleton mt-2 h-3 w-20"></div>
            </div>
          }
        </div>
        <div class="cp-card p-6">
          <div class="cp-skeleton h-5 w-56"></div>
          <div class="cp-skeleton mt-6 h-40 w-full"></div>
        </div>
      }
    </section>
  `,
})
export class OverviewComponent {
  readonly auth = inject(AuthService);
  readonly loading = signal(false);

  /** Permissions grouped by domain prefix (e.g. "user:read" → "user"). Real data only. */
  readonly segments = computed<DonutSegment[]>(() => {
    const perms = this.auth.currentUser()?.permissions ?? [];
    if (perms.length === 0) return [];
    const groups = new Map<string, number>();
    for (const p of perms) {
      const key = p.includes(':') ? p.split(':')[0] : p.includes('_') ? p.split('_')[0] : 'général';
      groups.set(key, (groups.get(key) ?? 0) + 1);
    }
    return [...groups.entries()]
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value);
  });

  refresh(): void {
    this.loading.set(true);
    this.auth.me().subscribe({
      next: () => this.loading.set(false),
      error: () => this.loading.set(false),
    });
  }

  memberSince(iso?: string): string {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' });
  }
}

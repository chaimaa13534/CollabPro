import { Component, inject, signal } from '@angular/core';
import { NgIconComponent } from '@ng-icons/core';
import { AuthService } from '../../../core/services/auth.service';
import { ThemeService, ThemePref } from '../../../core/services/theme.service';
import { ToastService } from '../../../shared/components/toast/toast.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';

interface ThemeOption {
  value: ThemePref;
  label: string;
  description: string;
  icon: string;
}

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [NgIconComponent, PageHeaderComponent],
  template: `
    <section class="animate-fade-in space-y-6">
      <app-page-header title="Paramètres" subtitle="Apparence et session."></app-page-header>

      <!-- Appearance -->
      <div class="cp-card p-6">
        <div class="flex items-center gap-2">
          <ng-icon name="lucideSettings" size="18" class="text-muted-fg"></ng-icon>
          <h2 class="text-base font-semibold text-foreground">Apparence</h2>
        </div>
        <p class="mt-1 text-sm text-muted-fg">Choisissez le thème de l'interface. « Système » suit la préférence de votre OS.</p>

        <div class="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          @for (opt of themeOptions; track opt.value) {
            <button
              type="button"
              class="flex items-center gap-3 rounded-xl border p-4 text-left transition active:scale-[0.98]"
              [class]="theme.pref() === opt.value
                ? 'border-brand-500 bg-brand-600/5 ring-1 ring-brand-500/30'
                : 'border-border hover:bg-surface-2'"
              (click)="theme.set(opt.value)"
              [attr.aria-pressed]="theme.pref() === opt.value"
            >
              <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                [class]="theme.pref() === opt.value ? 'bg-brand-600 text-white' : 'bg-surface-2 text-muted-fg'">
                <ng-icon [name]="opt.icon" size="18"></ng-icon>
              </span>
              <span class="min-w-0">
                <span class="block text-sm font-semibold text-foreground">{{ opt.label }}</span>
                <span class="block text-xs text-muted-fg">{{ opt.description }}</span>
              </span>
            </button>
          }
        </div>
        <p class="mt-4 text-xs text-muted-fg">
          <ng-icon name="lucideInfo" size="13" class="align-middle"></ng-icon>
          Le thème actuel est <span class="font-medium text-foreground">{{ theme.isDark() ? 'sombre' : 'clair' }}</span>.
          Il est appliqué instantanément et persistant entre les sessions.
        </p>
      </div>

      <!-- Session -->
      <div class="cp-card p-6">
        <div class="flex items-center gap-2">
          <ng-icon name="lucideShieldCheck" size="18" class="text-muted-fg"></ng-icon>
          <h2 class="text-base font-semibold text-foreground">Session</h2>
        </div>
        <p class="mt-1 text-sm text-muted-fg">Informations sur votre connexion courante.</p>

        <dl class="mt-5 space-y-3 text-sm">
          <div class="flex items-center justify-between border-b border-border pb-3">
            <dt class="flex items-center gap-2 text-muted-fg"><ng-icon name="lucideMail" size="14"></ng-icon>Utilisateur</dt>
            <dd class="font-medium text-foreground">{{ auth.currentUser()?.email }}</dd>
          </div>
          <div class="flex items-center justify-between border-b border-border pb-3">
            <dt class="flex items-center gap-2 text-muted-fg"><ng-icon name="lucideKeyRound" size="14"></ng-icon>Jeton d'accès</dt>
            <dd [class]="auth.accessToken() ? 'cp-badge-success' : 'cp-badge-danger'">
              <span class="h-1.5 w-1.5 rounded-full" [class]="auth.accessToken() ? 'bg-success' : 'bg-danger'"></span>
              {{ auth.accessToken() ? 'Présent' : 'Absent' }}
            </dd>
          </div>
          <div class="flex items-center justify-between">
            <dt class="flex items-center gap-2 text-muted-fg"><ng-icon name="lucideLock" size="14"></ng-icon>Mode</dt>
            <dd class="font-medium text-foreground">JWT (Bearer)</dd>
          </div>
        </dl>

        <div class="mt-5 flex flex-wrap gap-3">
          <button class="cp-btn-ghost" (click)="refresh()" [disabled]="refreshing()">
            <ng-icon name="lucideRefreshCw" size="16" [class.animate-spin]="refreshing()"></ng-icon>
            Renouveler le jeton
          </button>
          <button class="cp-btn-danger" (click)="auth.logout()">
            <ng-icon name="lucideLogOut" size="16"></ng-icon>
            Se déconnecter
          </button>
        </div>
      </div>
    </section>
  `,
})
export class SettingsComponent {
  readonly auth = inject(AuthService);
  readonly theme = inject(ThemeService);
  private readonly toast = inject(ToastService);

  readonly refreshing = signal(false);

  readonly themeOptions: ThemeOption[] = [
    { value: 'light', label: 'Clair', description: 'Interface lumineuse', icon: 'lucideSun' },
    { value: 'dark', label: 'Sombre', description: 'Interface tamisée', icon: 'lucideMoon' },
    { value: 'system', label: 'Système', description: 'Suit l\'OS', icon: 'lucideMonitor' },
  ];

  refresh(): void {
    this.refreshing.set(true);
    this.auth.refresh().subscribe({
      next: () => {
        this.refreshing.set(false);
        this.toast.success('Jeton renouvelé.');
      },
      error: () => {
        this.refreshing.set(false);
        this.toast.error('Renouvellement impossible. Reconnectez-vous.');
      },
    });
  }
}

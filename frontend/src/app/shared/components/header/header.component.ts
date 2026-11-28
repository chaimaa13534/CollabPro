import { Component, EventEmitter, Output, inject, signal } from '@angular/core';
import { NgIconComponent } from '@ng-icons/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ThemeService } from '../../../core/services/theme.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [NgIconComponent],
  template: `
    <header class="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-2 border-b border-border bg-bg/80 px-4 backdrop-blur lg:px-6">
      <!-- Mobile menu trigger -->
      <button class="cp-btn-icon lg:hidden" (click)="menu.emit()" aria-label="Ouvrir le menu">
        <ng-icon name="lucideMenu" size="20"></ng-icon>
      </button>

      <!-- Section context (lightweight, non-functional cue) -->
      <div class="hidden items-center gap-2 text-sm text-muted-fg sm:flex">
        <span class="font-medium text-foreground">CollabPro</span>
        <span class="text-muted-fg/50">/</span>
        <span>Espace de travail</span>
      </div>

      <div class="flex-1"></div>

      <!-- Theme toggle -->
      <button
        class="cp-btn-icon"
        (click)="theme.toggle()"
        [attr.aria-label]="theme.isDark() ? 'Activer le thème clair' : 'Activer le thème sombre'"
        [title]="theme.isDark() ? 'Thème clair' : 'Thème sombre'"
      >
        <ng-icon [name]="theme.isDark() ? 'lucideSun' : 'lucideMoon'" size="18"></ng-icon>
      </button>

      <!-- Avatar menu -->
      <div class="relative">
        <button
          class="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 transition hover:bg-surface-2"
          (click)="menuOpen.set(!menuOpen())"
          aria-haspopup="menu"
          [attr.aria-expanded]="menuOpen()"
        >
          <span class="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-xs font-semibold text-white">
            {{ auth.initials() }}
          </span>
          <span class="hidden text-sm font-medium text-foreground md:block">{{ auth.fullName() }}</span>
          <ng-icon name="lucideChevronDown" size="16" class="text-muted-fg"></ng-icon>
        </button>

        @if (menuOpen()) {
          <!-- Click-away backdrop -->
          <div class="fixed inset-0 z-30" (click)="menuOpen.set(false)"></div>

          <div
            class="absolute right-0 z-40 mt-2 w-60 overflow-hidden rounded-xl border border-border bg-surface py-1 shadow-pop animate-scale-in"
            role="menu"
          >
            <div class="border-b border-border px-4 py-3">
              <p class="truncate text-sm font-semibold text-foreground">{{ auth.fullName() }}</p>
              <p class="truncate text-xs text-muted-fg">{{ auth.currentUser()?.email }}</p>
            </div>
            <button class="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-foreground transition hover:bg-surface-2" (click)="goProfile()" role="menuitem">
              <ng-icon name="lucideUserRound" size="16" class="text-muted-fg"></ng-icon> Mon profil
            </button>
            <button class="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-foreground transition hover:bg-surface-2" (click)="goSettings()" role="menuitem">
              <ng-icon name="lucideSettings" size="16" class="text-muted-fg"></ng-icon> Paramètres
            </button>
            <div class="my-1 border-t border-border"></div>
            <button class="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-danger transition hover:bg-danger/10" (click)="logout()" role="menuitem">
              <ng-icon name="lucideLogOut" size="16"></ng-icon> Déconnexion
            </button>
          </div>
        }
      </div>
    </header>
  `,
})
export class HeaderComponent {
  @Output() menu = new EventEmitter<void>();
  readonly auth = inject(AuthService);
  readonly theme = inject(ThemeService);
  private readonly router = inject(Router);

  readonly menuOpen = signal(false);

  goProfile(): void {
    this.menuOpen.set(false);
    void this.router.navigate(['/dashboard/profile']);
  }

  goSettings(): void {
    this.menuOpen.set(false);
    void this.router.navigate(['/dashboard/settings']);
  }

  logout(): void {
    this.menuOpen.set(false);
    this.auth.logout();
  }
}

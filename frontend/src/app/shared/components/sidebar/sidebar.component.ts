import { Component, EventEmitter, Input, Output, computed, inject } from '@angular/core';
import { NgIconComponent } from '@ng-icons/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

interface NavItem {
  label: string;
  icon: string;
  path: string;
  description: string;
  /** When true the link is shown only to ROLE_ADMIN. */
  adminOnly?: boolean;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [NgIconComponent, RouterLink, RouterLinkActive],
  // The host is a flex item of the dashboard's `flex h-screen` shell. Making it
  // a flex container too lets the inner <aside> stretch to the host's full
  // height (the viewport), so the sidebar runs the whole length of the page
  // instead of stopping at its content height. On mobile the <aside> is
  // `position: fixed` (drawer overlay) and is unaffected.
  styles: [':host { display: flex; }'],
  template: `
    <!-- Mobile backdrop -->
    @if (open) {
      <div class="fixed inset-0 z-30 bg-black/40 backdrop-blur-sm lg:hidden" (click)="close.emit()"></div>
    }

    <aside
      class="fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-border bg-surface transition-transform duration-300 lg:static lg:translate-x-0"
      [class.translate-x-0]="open"
      [class.-translate-x-full]="!open"
    >
      <!-- Brand -->
      <div class="flex h-16 shrink-0 items-center gap-2.5 border-b border-border px-5">
        <span class="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white shadow-sm">
          <ng-icon name="lucideBoxes" size="20"></ng-icon>
        </span>
        <div class="leading-tight">
          <span class="block text-[15px] font-bold tracking-tight text-foreground">CollabPro</span>
          <span class="block text-[11px] font-medium text-muted-fg">Plateforme collaborative</span>
        </div>
        <button class="cp-btn-icon ml-auto lg:hidden" (click)="close.emit()" aria-label="Fermer le menu">
          <ng-icon name="lucideX" size="18"></ng-icon>
        </button>
      </div>

      <!-- Nav -->
      <nav class="flex-1 overflow-y-auto px-3 py-4">
        <p class="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-fg">Plateforme</p>
        <ul class="space-y-1">
          @for (item of items(); track item.path) {
            <li>
              <a
                [routerLink]="item.path"
                routerLinkActive="cp-nav-active"
                [routerLinkActiveOptions]="{ exact: false }"
                class="cp-nav-link"
                (click)="close.emit()"
                [title]="item.description"
              >
                <ng-icon [name]="item.icon" size="18"></ng-icon>
                <span class="truncate">{{ item.label }}</span>
              </a>
            </li>
          }
        </ul>
      </nav>

      <!-- User mini-card -->
      <div class="border-t border-border p-3">
        <div class="flex items-center gap-3 rounded-lg px-2 py-1.5">
          <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-semibold text-white">
            {{ auth.initials() }}
          </span>
          <div class="min-w-0 flex-1 leading-tight">
            <p class="truncate text-sm font-medium text-foreground">{{ auth.fullName() }}</p>
            <p class="truncate text-xs text-muted-fg">{{ auth.currentUser()?.email }}</p>
          </div>
          <button class="cp-btn-icon h-8 w-8 hover:text-danger" (click)="auth.logout()" title="Déconnexion" aria-label="Déconnexion">
            <ng-icon name="lucideLogOut" size="17"></ng-icon>
          </button>
        </div>
      </div>
    </aside>
  `,
})
export class SidebarComponent {
  @Input() open = false;
  @Output() close = new EventEmitter<void>();
  readonly auth = inject(AuthService);

  /**
   * The directory link is admin-only (mirrors the {@code adminGuard} on
   * {@code /dashboard/users}); everything else is visible to any signed-in user.
   */
  private readonly allItems: NavItem[] = [
    { label: 'Vue d’ensemble', icon: 'lucideLayoutDashboard', path: '/dashboard/overview', description: 'Tableau de bord' },
    { label: 'Projets', icon: 'lucideFolderKanban', path: '/dashboard/projects', description: 'Espaces et projets' },
    { label: 'Tâches', icon: 'lucideListTodo', path: '/dashboard/tasks', description: 'Mes tâches assignées' },
    { label: 'Assistant IA', icon: 'lucideSparkles', path: '/dashboard/ai', description: 'Génération de tâches et Q&A projet' },
    { label: 'Mon profil', icon: 'lucideUserRound', path: '/dashboard/profile', description: 'Rôles et permissions' },
    { label: 'Utilisateurs', icon: 'lucideUsers', path: '/dashboard/users', description: 'Annuaire des membres', adminOnly: true },
    { label: 'Paramètres', icon: 'lucideSettings', path: '/dashboard/settings', description: 'Thème et session' },
  ];

  readonly items = computed<NavItem[]>(() =>
    this.allItems.filter((i) => !i.adminOnly || this.auth.isAdmin()),
  );
}

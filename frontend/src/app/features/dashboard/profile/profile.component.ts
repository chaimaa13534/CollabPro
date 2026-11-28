import { Component, inject } from '@angular/core';
import { NgIconComponent } from '@ng-icons/core';
import { AuthService } from '../../../core/services/auth.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [NgIconComponent, PageHeaderComponent],
  template: `
    <section class="animate-fade-in space-y-6">
      <app-page-header title="Mon profil" subtitle="Vos informations, rôles et permissions."></app-page-header>

      @if (auth.currentUser(); as u) {
        <!-- Identity card -->
        <div class="cp-card overflow-hidden">
          <div class="h-20 bg-white"></div>
          <div class="px-6 pb-6">
            <div class="-mt-10 flex flex-wrap items-end gap-4">
              <div class="flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-surface bg-brand-600 text-2xl font-bold text-white shadow-card">
                {{ auth.initials() }}
              </div>
              <div class="min-w-0 flex-1 pb-1">
                <h2 class="truncate text-xl font-bold text-foreground">{{ u.firstName }} {{ u.lastName }}</h2>
                <p class="truncate text-sm text-muted-fg">{{ u.email }}</p>
              </div>
              <span [class]="u.enabled ? 'cp-badge-success' : 'cp-badge-danger'" class="mb-1">
                <span class="h-1.5 w-1.5 rounded-full" [class]="u.enabled ? 'bg-success' : 'bg-danger'"></span>
                {{ u.enabled ? 'Actif' : 'Inactif' }}
              </span>
            </div>

            <div class="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div class="rounded-xl border border-border bg-surface-2 p-4">
                <p class="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-fg"><ng-icon name="lucideHash" size="13"></ng-icon>Identifiant</p>
                <p class="mt-1.5 text-sm font-semibold text-foreground">#{{ u.id }}</p>
              </div>
              <div class="rounded-xl border border-border bg-surface-2 p-4">
                <p class="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-fg"><ng-icon name="lucideCalendar" size="13"></ng-icon>Créé le</p>
                <p class="mt-1.5 text-sm font-semibold text-foreground">{{ fmt(u.createdAt) }}</p>
              </div>
              <div class="rounded-xl border border-border bg-surface-2 p-4">
                <p class="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-fg"><ng-icon name="lucideMail" size="13"></ng-icon>E-mail</p>
                <p class="mt-1.5 truncate text-sm font-semibold text-foreground" [title]="u.email">{{ u.email }}</p>
              </div>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <!-- Roles -->
          <div class="cp-card p-6">
            <div class="flex items-center justify-between">
              <h3 class="text-base font-semibold text-foreground">Rôles</h3>
              <span class="cp-badge-neutral">{{ u.roles.length }}</span>
            </div>
            <p class="mt-0.5 text-sm text-muted-fg">Rôles attribués à votre compte.</p>
            <div class="mt-4 flex flex-wrap gap-2">
              @for (role of u.roles; track role) {
                <span class="cp-badge-brand"><ng-icon name="lucideShieldCheck" size="13"></ng-icon>{{ role }}</span>
              }
              @if (u.roles.length === 0) {
                <p class="text-sm text-muted-fg">Aucun rôle attribué.</p>
              }
            </div>
          </div>

          <!-- Permissions -->
          <div class="cp-card p-6">
            <div class="flex items-center justify-between">
              <h3 class="text-base font-semibold text-foreground">Permissions</h3>
              <span class="cp-badge-neutral">{{ u.permissions.length }}</span>
            </div>
            <p class="mt-0.5 text-sm text-muted-fg">Capacités effectives (union des rôles).</p>
            @if (u.permissions.length > 0) {
              <ul class="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                @for (perm of u.permissions; track perm) {
                  <li class="flex items-center gap-2 rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm text-foreground/90">
                    <ng-icon name="lucideCheck" size="15" class="text-success"></ng-icon>
                    <code class="truncate font-mono text-xs">{{ perm }}</code>
                  </li>
                }
              </ul>
            } @else {
              <div class="mt-6 flex flex-col items-center justify-center gap-2 py-6 text-center">
                <span class="flex h-10 w-10 items-center justify-center rounded-full bg-surface-2 text-muted-fg"><ng-icon name="lucideInbox" size="20"></ng-icon></span>
                <p class="text-sm text-muted-fg">Aucune permission effective.</p>
              </div>
            }
          </div>
        </div>
      } @else {
        <div class="cp-card p-6">
          <div class="cp-skeleton h-20 w-full"></div>
          <div class="mt-4 cp-skeleton h-8 w-48"></div>
        </div>
      }
    </section>
  `,
})
export class ProfileComponent {
  readonly auth = inject(AuthService);

  fmt(iso: string): string {
    return new Date(iso).toLocaleString('fr-FR', {
      day: '2-digit', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }
}

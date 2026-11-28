import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgIconComponent } from '@ng-icons/core';
import { AuthService } from '../../../core/services/auth.service';
import { User } from '../../../core/models/user.model';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';

@Component({
    selector: 'app-users',
    standalone: true,
    imports: [FormsModule, NgIconComponent, PageHeaderComponent],
    template: `
        <section class="animate-fade-in space-y-6">
            <app-page-header title="Utilisateurs" subtitle="Annuaire des membres de la plateforme."></app-page-header>

            <div class="cp-card overflow-hidden">
                <!-- Toolbar -->
                <div class="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div class="flex items-center gap-2 text-sm text-muted-fg">
                        <ng-icon name="lucideUsers" size="16"></ng-icon>
                        <span>{{ countLabel() }}</span>
                    </div>
                    <div class="relative w-full sm:w-64">
                        <ng-icon name="lucideSearch" size="15" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-fg"></ng-icon>
                        <input
                                type="search"
                                [ngModel]="query()"
                                (ngModelChange)="query.set($event)"
                                placeholder="Rechercher (nom, e-mail)…"
                                class="cp-input cp-input-has-icon h-9 py-2 text-sm"
                        />
                    </div>
                </div>

                <!-- Table -->
                <div class="overflow-x-auto">
                    <table class="cp-table">
                        <thead>
                        <tr>
                            <th>Utilisateur</th>
                            <th>E-mail</th>
                            <th>Rôles</th>
                            <th>Statut</th>
                            <th>Créé le</th>
                        </tr>
                        </thead>
                        <tbody>
                            @if (loading()) {
                                @for (s of skeletons(); track s) {
                                    <tr>
                                        <td>
                                            <div class="flex items-center gap-3">
                                                <span class="h-9 w-9 shrink-0 animate-pulse rounded-full bg-surface-2"></span>
                                                <div class="space-y-1.5">
                                                    <span class="block h-3 w-28 animate-pulse rounded bg-surface-2"></span>
                                                    <span class="block h-2.5 w-12 animate-pulse rounded bg-surface-2"></span>
                                                </div>
                                            </div>
                                        </td>
                                        <td><span class="block h-3 w-40 animate-pulse rounded bg-surface-2"></span></td>
                                        <td><span class="block h-5 w-24 animate-pulse rounded-full bg-surface-2"></span></td>
                                        <td><span class="block h-5 w-16 animate-pulse rounded-full bg-surface-2"></span></td>
                                        <td><span class="block h-3 w-20 animate-pulse rounded bg-surface-2"></span></td>
                                    </tr>
                                }
                            } @else if (error()) {
                                <tr>
                                    <td colspan="5">
                                        <div class="flex flex-col items-center justify-center gap-2 py-12 text-center">
                                            <span class="flex h-11 w-11 items-center justify-center rounded-full bg-surface-2 text-danger"><ng-icon name="lucideCircleAlert" size="22"></ng-icon></span>
                                            <p class="text-sm font-medium text-foreground">Impossible de charger l’annuaire</p>
                                            <p class="text-xs text-muted-fg">Le service est injoignable ou vous n’avez pas le droit d’y accéder.</p>
                                            <button class="cp-btn-subtle mt-2 h-8" (click)="load()">
                                                <ng-icon name="lucideRefreshCw" size="15"></ng-icon>
                                                Réessayer
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            } @else if (rows().length > 0) {
                                @for (u of rows(); track u.id) {
                                    <tr>
                                        <td>
                                            <div class="flex items-center gap-3">
                                                <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-semibold text-white">{{ initials(u) }}</span>
                                                <div class="min-w-0">
                                                    <p class="font-medium text-foreground">{{ u.firstName }} {{ u.lastName }}</p>
                                                    <p class="text-xs text-muted-fg">#{{ u.id }}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td class="text-muted-fg">{{ u.email }}</td>
                                        <td>
                                            <div class="flex flex-wrap gap-1">
                                                @for (r of u.roles; track r) {
                                                    <span [class]="r === 'ROLE_ADMIN' ? 'cp-badge-brand' : 'cp-badge-neutral'">{{ r }}</span>
                                                }
                                                @if (u.roles.length === 0) { <span class="text-xs text-muted-fg">—</span> }
                                            </div>
                                        </td>
                                        <td>
                      <span [class]="u.enabled ? 'cp-badge-success' : 'cp-badge-danger'">
                        <span class="h-1.5 w-1.5 rounded-full" [class]="u.enabled ? 'bg-success' : 'bg-danger'"></span>
                          {{ u.enabled ? 'Actif' : 'Inactif' }}
                      </span>
                                        </td>
                                        <td class="text-muted-fg">{{ fmt(u.createdAt) }}</td>
                                    </tr>
                                }
                            } @else {
                                <tr>
                                    <td colspan="5">
                                        <div class="flex flex-col items-center justify-center gap-2 py-12 text-center">
                                            <span class="flex h-11 w-11 items-center justify-center rounded-full bg-surface-2 text-muted-fg"><ng-icon name="lucideSearchX" size="22"></ng-icon></span>
                                            <p class="text-sm font-medium text-foreground">Aucun résultat</p>
                                            <p class="text-xs text-muted-fg">Aucun utilisateur ne correspond à « {{ query() }} ».</p>
                                        </div>
                                    </td>
                                </tr>
                            }
                        </tbody>
                    </table>
                </div>
            </div>
        </section>
    `,
})
export class UsersComponent implements OnInit {
    readonly auth = inject(AuthService);
    readonly query = signal('');

    private readonly _users = signal<User[]>([]);
    readonly loading = signal(true);
    readonly error = signal(false);

    /** 5 placeholder rows for the loading skeleton. */
    readonly skeletons = signal([0, 1, 2, 3, 4]);

    /** Filters the loaded directory by the search term (name or e-mail). */
    readonly rows = computed(() => {
        const q = this.query().trim().toLowerCase();
        const all = this._users();
        if (!q) return all;
        return all.filter((u) =>
            `${u.firstName} ${u.lastName} ${u.email}`.toLowerCase().includes(q),
        );
    });

    /** Toolbar count label, pluralized in French. */
    readonly countLabel = computed(() => {
        if (this.loading()) return 'Chargement…';
        const n = this.rows().length;
        return `${n} utilisateur${n > 1 ? 's affichés' : ' affiché'}`;
    });

    ngOnInit(): void {
        this.load();
    }

    /** Fetches the admin directory; flips loading/error signals accordingly. */
    load(): void {
        this.loading.set(true);
        this.error.set(false);
        this.auth.listUsers().subscribe({
            next: (users) => {
                this._users.set(users);
                this.loading.set(false);
            },
            error: () => {
                this._users.set([]);
                this.loading.set(false);
                this.error.set(true);
            },
        });
    }

    fmt(iso: string): string {
        return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
    }

    initials(u: { firstName: string; lastName: string }): string {
        return `${u.firstName.charAt(0)}${u.lastName.charAt(0)}`.toUpperCase();
    }
}
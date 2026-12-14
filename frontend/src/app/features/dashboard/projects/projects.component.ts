import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { NgIconComponent } from '@ng-icons/core';
import { ProjectService } from '../../../core/services/project.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../shared/components/toast/toast.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { Workspace } from '../../../core/models/project.model';

@Component({
  selector: 'app-projects',
  standalone: true,
    imports: [
        FormsModule, ReactiveFormsModule, RouterLink, NgIconComponent, PageHeaderComponent, StatCardComponent, ModalComponent,
    ],
  template: `
    <section class="animate-fade-in space-y-6">
      <app-page-header title="Projets" subtitle="Espaces de travail et projets collaboratifs de vos équipes.">
          <a routerLink="/dashboard/ai"
             class="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-transparent text-[#5B4FE0] transition hover:bg-[#5B4FE0]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B4FE0]/50"
             title="Assistant IA"
             aria-label="Ouvrir l'assistant IA">
              <ng-icon name="lucideSparkles" size="20"></ng-icon>
          </a>
        <button class="cp-btn-primary h-9" (click)="showCreate.set(true)">
          <ng-icon name="lucidePlus" size="16"></ng-icon>
          Nouvel espace
        </button>
      </app-page-header>

      <!-- KPI row -->
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <app-stat-card label="Espaces de travail" [value]="workspaces().length" icon="lucideBoxes" hint="Total des espaces accessibles"></app-stat-card>
        <app-stat-card label="Projets" [value]="totalProjects()" icon="lucideHash" tone="success" hint="Tous espaces confondus"></app-stat-card>
        <app-stat-card label="Mes espaces" [value]="myWorkspaceCount()" icon="lucideShieldCheck" tone="neutral" hint="Dont vous êtes propriétaire"></app-stat-card>
      </div>

      <!-- Toolbar + list -->
      <div class="cp-card overflow-hidden">
        <div class="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex items-center gap-2 text-sm text-muted-fg">
            <ng-icon name="lucideBoxes" size="16"></ng-icon>
            <span>{{ countLabel() }}</span>
          </div>
          <div class="relative w-full sm:w-64">
            <ng-icon name="lucideSearch" size="15" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-fg"></ng-icon>
            <input type="search" [ngModel]="query()" (ngModelChange)="query.set($event)"
              placeholder="Rechercher un espace…" class="cp-input cp-input-has-icon h-9 py-2 text-sm" />
          </div>
        </div>

        <div class="p-5">
          @if (loading()) {
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              @for (s of skeletons(); track s) {
                <div class="cp-card p-5">
                  <div class="flex items-center gap-3">
                    <span class="h-10 w-10 animate-pulse rounded-lg bg-surface-2"></span>
                    <div class="space-y-1.5"><span class="block h-3.5 w-32 animate-pulse rounded bg-surface-2"></span><span class="block h-2.5 w-20 animate-pulse rounded bg-surface-2"></span></div>
                  </div>
                  <span class="mt-4 block h-3 w-full animate-pulse rounded bg-surface-2"></span>
                  <span class="mt-2 block h-3 w-2/3 animate-pulse rounded bg-surface-2"></span>
                </div>
              }
            </div>
          } @else if (error()) {
            <div class="flex flex-col items-center justify-center gap-2 py-12 text-center">
              <span class="flex h-11 w-11 items-center justify-center rounded-full bg-surface-2 text-danger"><ng-icon name="lucideCircleAlert" size="22"></ng-icon></span>
              <p class="text-sm font-medium text-foreground">Impossible de charger les espaces</p>
              <p class="text-xs text-muted-fg">Le project-service est injoignable. Démarrez la stack puis réessayez.</p>
              <button class="cp-btn-subtle mt-2 h-8" (click)="load()">
                <ng-icon name="lucideRefreshCw" size="15"></ng-icon> Réessayer
              </button>
            </div>
          } @else if (rows().length > 0) {
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              @for (w of rows(); track w.id) {
                <div class="cp-card cp-card-hover flex flex-col p-5">
                  <div class="flex items-start gap-3">
                    <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-600/10 text-brand-700 dark:text-brand-300">
                      <ng-icon name="lucideBoxes" size="20"></ng-icon>
                    </span>
                    <div class="min-w-0 flex-1">
                      <p class="truncate font-semibold text-foreground">{{ w.name }}</p>
                      <p class="truncate text-xs text-muted-fg">Espace #{{ w.id }}</p>
                    </div>
                  </div>

                  <p class="mt-3 line-clamp-2 min-h-[2.5rem] text-sm text-muted-fg">{{ w.description || 'Aucune description.' }}</p>

                  <div class="mt-4 flex items-center gap-4 text-xs text-muted-fg">
                    <span class="inline-flex items-center gap-1.5"><ng-icon name="lucideHash" size="13"></ng-icon>{{ w.projectCount }} projet{{ w.projectCount > 1 ? 's' : '' }}</span>
                    <span class="inline-flex items-center gap-1.5"><ng-icon name="lucideCalendarDays" size="13"></ng-icon>{{ fmt(w.createdAt) }}</span>
                  </div>

                  <div class="mt-4 flex items-center gap-2 border-t border-border pt-4">
                    <button class="cp-btn-subtle h-8 flex-1" (click)="open(w)">
                      Ouvrir
                      <ng-icon name="lucideArrowRight" size="15"></ng-icon>
                    </button>
                    <button class="cp-btn-icon h-8 w-8 hover:text-danger" (click)="askDelete(w)" title="Supprimer l’espace" aria-label="Supprimer">
                      <ng-icon name="lucideTrash2" size="16"></ng-icon>
                    </button>
                  </div>
                </div>
              }
            </div>
          } @else {
            <div class="flex flex-col items-center justify-center gap-2 py-12 text-center">
              <span class="flex h-11 w-11 items-center justify-center rounded-full bg-surface-2 text-muted-fg"><ng-icon name="lucideInbox" size="22"></ng-icon></span>
              <p class="text-sm font-medium text-foreground">Aucun espace de travail</p>
              <p class="text-xs text-muted-fg">Créez votre premier espace pour y ajouter des projets.</p>
              <button class="cp-btn-primary mt-2 h-9" (click)="showCreate.set(true)">
                <ng-icon name="lucidePlus" size="16"></ng-icon> Nouvel espace
              </button>
            </div>
          }
        </div>
      </div>
    </section>

    <!-- Create workspace modal -->
    <app-modal [open]="showCreate()" title="Nouvel espace de travail" (close)="showCreate.set(false)" (backdrop)="showCreate.set(false)">
      <form [formGroup]="form" (ngSubmit)="submitCreate()" class="space-y-4">
        <div>
          <label class="cp-label" for="ws-name">Nom</label>
          <input id="ws-name" formControlName="name" class="cp-input" [class.cp-error]="invalid('name')" placeholder="Ex. Pôle Produit" />
          @if (invalid('name')) { <p class="cp-error-text"><ng-icon name="lucideCircleAlert" size="13"></ng-icon>Le nom est requis.</p> }
        </div>
        <div>
          <label class="cp-label" for="ws-desc">Description</label>
          <textarea id="ws-desc" formControlName="description" rows="3" class="cp-input resize-none" placeholder="Courte description de l’espace…"></textarea>
          <p class="cp-hint">Vous en serez le propriétaire ({{ auth.fullName() }}).</p>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" class="cp-btn-ghost h-9" (click)="showCreate.set(false)">Annuler</button>
          <button type="submit" class="cp-btn-primary h-9" [disabled]="saving()">
            @if (saving()) { <span class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span> Création… }
            @else { Créer l’espace <ng-icon name="lucideArrowRight" size="16"></ng-icon> }
          </button>
        </div>
      </form>
    </app-modal>

    <!-- Delete confirmation modal -->
    <app-modal [open]="!!pendingDelete()" title="Supprimer l’espace" (close)="pendingDelete.set(null)" (backdrop)="pendingDelete.set(null)">
      @if (pendingDelete(); as w) {
        <div class="space-y-4">
          <p class="text-sm text-foreground">
            Voulez-vous vraiment supprimer l’espace <span class="font-semibold">{{ w.name }}</span>&nbsp;?
            Les projets qu’il contient seront également supprimés. Cette action est irréversible.
          </p>
          <div class="flex justify-end gap-2">
            <button class="cp-btn-ghost h-9" (click)="pendingDelete.set(null)">Annuler</button>
            <button class="cp-btn-danger h-9" [disabled]="deleting()" (click)="confirmDelete()">
              @if (deleting()) { <span class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span> Suppression… }
              @else { <ng-icon name="lucideTrash2" size="16"></ng-icon> Supprimer }
            </button>
          </div>
        </div>
      }
    </app-modal>
  `,
})
export class ProjectsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly projectService = inject(ProjectService);
  readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  private readonly _workspaces = signal<Workspace[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly query = signal('');
  readonly skeletons = signal([0, 1, 2, 3, 4]);

  readonly showCreate = signal(false);
  readonly saving = signal(false);
  readonly pendingDelete = signal<Workspace | null>(null);
  readonly deleting = signal(false);

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required]],
    description: [''],
  });

  readonly workspaces = this._workspaces.asReadonly();

  readonly rows = computed(() => {
    const q = this.query().trim().toLowerCase();
    const all = this._workspaces();
    if (!q) return all;
    return all.filter((w) => w.name.toLowerCase().includes(q));
  });

  readonly totalProjects = computed(() => this._workspaces().reduce((s, w) => s + w.projectCount, 0));

  readonly myWorkspaceCount = computed(() => {
    const me = this.auth.currentUser()?.id;
    return this._workspaces().filter((w) => w.ownerId === me).length;
  });

  readonly countLabel = computed(() => {
    if (this.loading()) return 'Chargement…';
    const n = this.rows().length;
    return `${n} espace${n > 1 ? 's' : ''} affiché${n > 1 ? 's' : ''}`;
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(false);
    this.projectService.listWorkspaces().subscribe({
      next: (list) => { this._workspaces.set(list); this.loading.set(false); },
      error: () => { this._workspaces.set([]); this.loading.set(false); this.error.set(true); },
    });
  }

  open(w: Workspace): void {
    void this.router.navigate(['/dashboard/projects/workspace', w.id]);
  }

  invalid(field: string): boolean {
    const c = this.form.get(field);
    return !!c && c.invalid && (c.dirty || c.touched);
  }

  submitCreate(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const ownerId = this.auth.currentUser()?.id;
    if (!ownerId) { this.toast.error('Session expirée, reconnectez-vous.'); return; }
    this.saving.set(true);
    const { name, description } = this.form.getRawValue();
    this.projectService.createWorkspace({ name, description: description || undefined, ownerId }).subscribe({
      next: (w) => {
        this.saving.set(false);
        this.showCreate.set(false);
        this.form.reset();
        this.toast.success(`Espace « ${w.name} » créé.`);
        this.router.navigate(['/dashboard/projects/workspace', w.id]);
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        this.toast.error(this.extract(e, 'Création impossible.'));
      },
    });
  }

  askDelete(w: Workspace): void {
    this.pendingDelete.set(w);
  }

  confirmDelete(): void {
    const w = this.pendingDelete();
    if (!w) return;
    this.deleting.set(true);
    this.projectService.deleteWorkspace(w.id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.pendingDelete.set(null);
        this._workspaces.update((list) => list.filter((x) => x.id !== w.id));
        this.toast.success('Espace supprimé.');
      },
      error: () => {
        this.deleting.set(false);
        this.toast.error('Suppression impossible.');
      },
    });
  }

  fmt(iso: string): string {
    return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  private extract(err: HttpErrorResponse, fallback: string): string {
    if (err.status === 0) return 'Serveur injoignable. Démarrez la stack ou ajustez proxy.conf.json.';
    if (typeof err.error === 'string' && err.error) return err.error;
    if (err.error?.message) return err.error.message;
    return fallback;
  }
}

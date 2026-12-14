import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { NgIconComponent } from '@ng-icons/core';
import { ProjectService } from '../../../core/services/project.service';
import { ToastService } from '../../../shared/components/toast/toast.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import {
    Project, ProjectMember, ProjectRequest, ProjectStatus, Workspace,
    PROJECT_STATUS_LABELS,
} from '../../../core/models/project.model';

const STATUS_BADGE: Record<ProjectStatus, string> = {
    PENDING: 'cp-badge-warning',
    IN_PROGRESS: 'cp-badge-brand',
    COMPLETED: 'cp-badge-success',
    CANCELLED: 'cp-badge-danger',
};

const ROLES = ['OWNER', 'MANAGER', 'DEVELOPER', 'VIEWER'];

@Component({
    selector: 'app-workspace-detail',
    standalone: true,
    imports: [ReactiveFormsModule, RouterLink, NgIconComponent, PageHeaderComponent, ModalComponent],
    template: `
    <section class="animate-fade-in space-y-6">
      <button class="cp-btn-ghost h-8 self-start" routerLink="/dashboard/projects">
        <ng-icon name="lucideArrowLeft" size="16"></ng-icon> Espaces
      </button>

      @if (workspace(); as ws) {
        <app-page-header [title]="ws.name" [subtitle]="ws.description || 'Espace de travail sans description.'">
          <button class="cp-btn-primary h-9" (click)="showCreate.set(true)">
            <ng-icon name="lucidePlus" size="16"></ng-icon> Nouveau projet
          </button>
        </app-page-header>
      } @else if (loadingWs()) {
        <div class="cp-card p-5"><span class="block h-5 w-48 animate-pulse rounded bg-surface-2"></span><span class="mt-2 block h-3 w-72 animate-pulse rounded bg-surface-2"></span></div>
      }

      <div class="cp-card overflow-hidden">
        <div class="flex items-center gap-2 border-b border-border px-5 py-4 text-sm text-muted-fg">
          <ng-icon name="lucideHash" size="16"></ng-icon>
          <span>{{ countLabel() }}</span>
        </div>

        <div class="p-5">
          @if (loading()) {
            <div class="space-y-3">
              @for (s of skeletons(); track s) {
                <div class="cp-card p-4"><div class="flex items-center gap-3"><span class="h-9 w-9 animate-pulse rounded-lg bg-surface-2"></span><div class="space-y-1.5"><span class="block h-3.5 w-40 animate-pulse rounded bg-surface-2"></span><span class="block h-2.5 w-24 animate-pulse rounded bg-surface-2"></span></div></div></div>
              }
            </div>
          } @else if (error()) {
            <div class="flex flex-col items-center justify-center gap-2 py-12 text-center">
              <span class="flex h-11 w-11 items-center justify-center rounded-full bg-surface-2 text-danger"><ng-icon name="lucideCircleAlert" size="22"></ng-icon></span>
              <p class="text-sm font-medium text-foreground">Impossible de charger les projets</p>
              <button class="cp-btn-subtle mt-2 h-8" (click)="load()"><ng-icon name="lucideRefreshCw" size="15"></ng-icon> Réessayer</button>
            </div>
          } @else if (projects().length > 0) {
            <div class="space-y-3">
              @for (p of projects(); track p.id) {
                <div class="cp-card p-4">
                  <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div class="min-w-0">
                      <div class="flex items-center gap-2.5">
                        <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-600/10 text-brand-700 dark:text-brand-300"><ng-icon name="lucideLayoutDashboard" size="18"></ng-icon></span>
                        <div class="min-w-0">
                          <p class="truncate font-semibold text-foreground">{{ p.name }}</p>
                          <p class="truncate text-xs text-muted-fg">Projet #{{ p.id }}</p>
                        </div>
                        <span [class]="statusBadge(p.status)">{{ statusLabel(p.status) }}</span>
                      </div>
                      <p class="mt-2 text-sm text-muted-fg">{{ p.description || 'Aucune description.' }}</p>
                      <div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-fg">
                        @if (p.startDate) { <span class="inline-flex items-center gap-1.5"><ng-icon name="lucideCalendarDays" size="13"></ng-icon>Début {{ fmtDate(p.startDate) }}</span> }
                        @if (p.endDate) { <span class="inline-flex items-center gap-1.5"><ng-icon name="lucideCalendarDays" size="13"></ng-icon>Fin {{ fmtDate(p.endDate) }}</span> }
                        <span class="inline-flex items-center gap-1.5"><ng-icon name="lucideUsers" size="13"></ng-icon>{{ p.members?.length ?? 0 }} membre{{ (p.members?.length ?? 0) > 1 ? 's' : '' }}</span>
                      </div>
                    </div>

                    <div class="flex shrink-0 flex-wrap items-center gap-2">
                      <label class="sr-only" [for]="'status-' + p.id">Statut</label>
                      <select [id]="'status-' + p.id" [value]="p.status" (change)="changeStatus(p, $any($event.target).value)" class="cp-input h-9 w-auto py-1.5 text-sm">
                        @for (s of statusKeys; track s) { <option [value]="s">{{ statusLabel(s) }}</option> }
                      </select>
                      <button class="cp-btn-subtle h-8" (click)="toggleMembers(p)" [class.cp-nav-active]="expanded() === p.id">
                        <ng-icon name="lucideUsers" size="15"></ng-icon> Membres
                      </button>
                      <button class="cp-btn-subtle h-8" (click)="viewTasks(p)" title="Tâches du projet">
                        <ng-icon name="lucideListTodo" size="15"></ng-icon> Tâches
                      </button>
                      <button class="cp-btn-icon h-8 w-8 hover:text-danger" (click)="askDeleteProject(p)" title="Supprimer le projet" aria-label="Supprimer">
                        <ng-icon name="lucideTrash2" size="16"></ng-icon>
                      </button>
                    </div>
                  </div>

                  <!-- Members panel -->
                  @if (expanded() === p.id) {
                    <div class="mt-4 border-t border-border pt-4">
                      @if (membersLoading()) {
                        <div class="space-y-2">
                          @for (s of [0,1,2]; track s) { <span class="block h-8 w-full animate-pulse rounded bg-surface-2"></span> }
                        </div>
                      } @else {
                        <div class="overflow-x-auto">
                          <table class="cp-table">
                            <thead><tr><th>Membre</th><th>Rôle</th><th>Rejoint le</th><th></th></tr></thead>
                            <tbody>
                              @for (m of members(); track m.id) {
                                <tr>
                                  <td><span class="inline-flex items-center gap-2"><span class="flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-[10px] font-semibold text-white">U{{ m.userId }}</span><span class="text-muted-fg">Utilisateur #{{ m.userId }}</span></span></td>
                                  <td><span class="cp-badge-neutral">{{ m.projectRole }}</span></td>
                                  <td class="text-muted-fg">{{ fmt(m.joinedAt) }}</td>
                                  <td class="text-right"><button class="cp-btn-icon h-7 w-7 hover:text-danger" (click)="removeMember(p, m)" title="Retirer"><ng-icon name="lucideTrash2" size="14"></ng-icon></button></td>
                                </tr>
                              } @empty {
                                <tr><td colspan="4"><p class="py-4 text-center text-xs text-muted-fg">Aucun membre enregistré.</p></td></tr>
                              }
                            </tbody>
                          </table>
                        </div>

                        <!-- Add member inline form -->
                        <form class="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end" [formGroup]="memberForm" (ngSubmit)="addMember(p)">
                          <div class="flex-1">
                            <label class="cp-label" [for]="'mu-' + p.id">ID utilisateur</label>
                            <input [id]="'mu-' + p.id" type="number" min="1" formControlName="userId" class="cp-input h-9" placeholder="ex. 2" />
                          </div>
                          <div class="flex-1">
                            <label class="cp-label" [for]="'mr-' + p.id">Rôle</label>
                            <select [id]="'mr-' + p.id" formControlName="projectRole" class="cp-input h-9">
                              @for (r of roles; track r) { <option [value]="r">{{ r }}</option> }
                            </select>
                          </div>
                          <button type="submit" class="cp-btn-primary h-9" [disabled]="addingMember()">
                            <ng-icon name="lucideUserPlus" size="15"></ng-icon> Ajouter
                          </button>
                        </form>
                      }
                    </div>
                  }
                </div>
              }
            </div>
          } @else {
            <div class="flex flex-col items-center justify-center gap-2 py-12 text-center">
              <span class="flex h-11 w-11 items-center justify-center rounded-full bg-surface-2 text-muted-fg"><ng-icon name="lucideInbox" size="22"></ng-icon></span>
              <p class="text-sm font-medium text-foreground">Aucun projet dans cet espace</p>
              <p class="text-xs text-muted-fg">Créez un projet pour commencer à organiser les tâches.</p>
              <button class="cp-btn-primary mt-2 h-9" (click)="showCreate.set(true)"><ng-icon name="lucidePlus" size="16"></ng-icon> Nouveau projet</button>
            </div>
          }
        </div>
      </div>
    </section>

    <!-- Create project modal -->
    <app-modal [open]="showCreate()" title="Nouveau projet" (close)="showCreate.set(false)" (backdrop)="showCreate.set(false)">
      <form [formGroup]="form" (ngSubmit)="submitCreate()" class="space-y-4">
        <div>
          <label class="cp-label" for="p-name">Nom</label>
          <input id="p-name" formControlName="name" class="cp-input" [class.cp-error]="invalid('name')" placeholder="Ex. Refonte du portail" />
          @if (invalid('name')) { <p class="cp-error-text"><ng-icon name="lucideCircleAlert" size="13"></ng-icon>Le nom est requis.</p> }
        </div>
        <div>
          <label class="cp-label" for="p-desc">Description</label>
          <textarea id="p-desc" formControlName="description" rows="3" class="cp-input resize-none" placeholder="Objectifs, périmètre…"></textarea>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="cp-label" for="p-start">Début</label>
            <input id="p-start" type="date" formControlName="startDate" class="cp-input h-9" />
          </div>
          <div>
            <label class="cp-label" for="p-end">Fin</label>
            <input id="p-end" type="date" formControlName="endDate" class="cp-input h-9" />
          </div>
        </div>
        <div>
          <label class="cp-label" for="p-status">Statut</label>
          <select id="p-status" formControlName="status" class="cp-input h-9">
            @for (s of statusKeys; track s) { <option [value]="s">{{ statusLabel(s) }}</option> }
          </select>
        </div>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" class="cp-btn-ghost h-9" (click)="showCreate.set(false)">Annuler</button>
          <button type="submit" class="cp-btn-primary h-9" [disabled]="saving()">
            @if (saving()) { <span class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span> Création… }
            @else { Créer le projet <ng-icon name="lucideArrowRight" size="16"></ng-icon> }
          </button>
        </div>
      </form>
    </app-modal>

    <!-- Delete project confirmation -->
    <app-modal [open]="!!pendingDelete()" title="Supprimer le projet" (close)="pendingDelete.set(null)" (backdrop)="pendingDelete.set(null)">
      @if (pendingDelete(); as p) {
        <div class="space-y-4">
          <p class="text-sm text-foreground">Supprimer le projet <span class="font-semibold">{{ p.name }}</span>&nbsp;? Les tâches liées (task-service) ne seront pas supprimées automatiquement. Action irréversible.</p>
          <div class="flex justify-end gap-2">
            <button class="cp-btn-ghost h-9" (click)="pendingDelete.set(null)">Annuler</button>
            <button class="cp-btn-danger h-9" [disabled]="deleting()" (click)="confirmDeleteProject()">
              @if (deleting()) { <span class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span> Suppression… }
              @else { <ng-icon name="lucideTrash2" size="16"></ng-icon> Supprimer }
            </button>
          </div>
        </div>
      }
    </app-modal>
  `,
})
export class WorkspaceDetailComponent implements OnInit {
    private readonly fb = inject(FormBuilder);
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly projectService = inject(ProjectService);
    private readonly toast = inject(ToastService);

    readonly statusKeys = Object.keys(PROJECT_STATUS_LABELS) as ProjectStatus[];
    readonly roles = ROLES;

    workspaceId = 0;
    readonly workspace = signal<Workspace | null>(null);
    readonly loadingWs = signal(false);

    private readonly _projects = signal<Project[]>([]);
    readonly projects = this._projects.asReadonly();
    readonly loading = signal(true);
    readonly error = signal(false);
    readonly skeletons = signal([0, 1, 2, 3]);

    readonly showCreate = signal(false);
    readonly saving = signal(false);
    readonly pendingDelete = signal<Project | null>(null);
    readonly deleting = signal(false);

    // Members panel state
    readonly expanded = signal<number | null>(null);
    readonly members = signal<ProjectMember[]>([]);
    readonly membersLoading = signal(false);
    readonly addingMember = signal(false);

    readonly form = this.fb.nonNullable.group({
        name: ['', [Validators.required]],
        description: [''],
        startDate: [''],
        endDate: [''],
        status: ['PENDING' as ProjectStatus],
    });

    readonly memberForm = this.fb.nonNullable.group({
        userId: [0, [Validators.required, Validators.min(1)]],
        projectRole: ['DEVELOPER'],
    });

    readonly countLabel = computed(() => {
        if (this.loading()) return 'Chargement…';
        const n = this.projects().length;
        return `${n} projet${n > 1 ? 's' : ''} dans cet espace`;
    });

    ngOnInit(): void {
        this.route.paramMap.subscribe((pm) => {
            const id = Number(pm.get('id'));
            if (!Number.isNaN(id) && id > 0) {
                this.workspaceId = id;
                this.loadWorkspace();
                this.load();
            }
        });
    }

    private loadWorkspace(): void {
        this.loadingWs.set(true);
        this.projectService.getWorkspace(this.workspaceId).subscribe({
            next: (ws) => { this.workspace.set(ws); this.loadingWs.set(false); },
            error: () => { this.loadingWs.set(false); },
        });
    }

    load(): void {
        this.loading.set(true);
        this.error.set(false);
        this.projectService.listProjectsByWorkspace(this.workspaceId).subscribe({
            next: (list) => { this._projects.set(list); this.loading.set(false); },
            error: () => { this._projects.set([]); this.loading.set(false); this.error.set(true); },
        });
    }

    statusLabel(s: ProjectStatus): string { return PROJECT_STATUS_LABELS[s]; }
    statusBadge(s: ProjectStatus): string { return STATUS_BADGE[s]; }

    changeStatus(p: Project, status: ProjectStatus): void {
        if (status === p.status) return;
        this.projectService.updateProjectStatus(p.id, status).subscribe({
            next: (updated) => {
                this.patch(p.id, updated);
                this.toast.success(`Statut mis à jour : ${this.statusLabel(status)}.`);
            },
            error: () => this.toast.error('Statut inchangé.'),
        });
    }

    toggleMembers(p: Project): void {
        if (this.expanded() === p.id) { this.expanded.set(null); return; }
        this.expanded.set(p.id);
        this.membersLoading.set(true);
        this.members.set([]);
        this.projectService.listMembers(p.id).subscribe({
            next: (list) => { this.members.set(list); this.membersLoading.set(false); },
            error: () => { this.members.set([]); this.membersLoading.set(false); },
        });
    }

    addMember(p: Project): void {
        if (this.memberForm.invalid) { this.memberForm.markAllAsTouched(); return; }
        const { userId, projectRole } = this.memberForm.getRawValue();
        this.addingMember.set(true);
        this.projectService.addMember(p.id, { userId, projectRole }).subscribe({
            next: (m) => {
                this.addingMember.set(false);
                this.members.update((list) => [...list, m]);
                this.memberForm.reset({ userId: 0, projectRole: 'DEVELOPER' });
                this.toast.success('Membre ajouté.');
            },
            error: () => { this.addingMember.set(false); this.toast.error('Ajout impossible.'); },
        });
    }

    removeMember(p: Project, m: ProjectMember): void {
        this.projectService.removeMember(p.id, m.userId).subscribe({
            next: () => {
                this.members.update((list) => list.filter((x) => x.id !== m.id));
                this.toast.success('Membre retiré.');
            },
            error: () => this.toast.error('Suppression impossible.'),
        });
    }

    viewTasks(p: Project): void {
        void this.router.navigate(['/dashboard/tasks'], { queryParams: { project: p.id } });
    }

    invalid(field: string): boolean {
        const c = this.form.get(field);
        return !!c && c.invalid && (c.dirty || c.touched);
    }

    submitCreate(): void {
        if (this.form.invalid) { this.form.markAllAsTouched(); return; }
        const v = this.form.getRawValue();
        const req: ProjectRequest = {
            name: v.name,
            description: v.description || undefined,
            startDate: v.startDate || undefined,
            endDate: v.endDate || undefined,
            status: v.status,
        };
        this.saving.set(true);
        this.projectService.createProject(this.workspaceId, req).subscribe({
            next: (p) => {
                this.saving.set(false);
                this.showCreate.set(false);
                this.form.reset({ name: '', description: '', startDate: '', endDate: '', status: 'PENDING' });
                this._projects.update((list) => [p, ...list]);
                this.toast.success(`Projet « ${p.name} » créé.`);
            },
            error: (e: HttpErrorResponse) => {
                this.saving.set(false);
                this.toast.error(this.extract(e, 'Création impossible.'));
            },
        });
    }

    askDeleteProject(p: Project): void { this.pendingDelete.set(p); }

    confirmDeleteProject(): void {
        const p = this.pendingDelete();
        if (!p) return;
        this.deleting.set(true);
        this.projectService.deleteProject(p.id).subscribe({
            next: () => {
                this.deleting.set(false);
                this.pendingDelete.set(null);
                this._projects.update((list) => list.filter((x) => x.id !== p.id));
                this.toast.success('Projet supprimé.');
            },
            error: () => { this.deleting.set(false); this.toast.error('Suppression impossible.'); },
        });
    }

    private patch(id: number, updated: Project): void {
        this._projects.update((list) => list.map((p) => (p.id === id ? { ...p, ...updated } : p)));
    }

    fmtDate(iso: string): string { return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }); }
    fmt(iso: string): string { return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }); }

    private extract(err: HttpErrorResponse, fallback: string): string {
        if (err.status === 0) return 'Serveur injoignable. Démarrez la stack ou ajustez proxy.conf.json.';
        if (typeof err.error === 'string' && err.error) return err.error;
        if (err.error?.message) return err.error.message;
        return fallback;
    }
}
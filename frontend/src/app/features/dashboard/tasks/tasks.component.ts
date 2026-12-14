import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { NgIconComponent } from '@ng-icons/core';
import { forkJoin } from 'rxjs';
import { TaskService } from '../../../core/services/task.service';
import { ProjectService } from '../../../core/services/project.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../shared/components/toast/toast.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatCardComponent } from '../../../shared/components/stat-card/stat-card.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { Project, Workspace } from '../../../core/models/project.model';
import {
    Attachment, Comment, Priority, Task, TaskHistory, TaskRequest, TaskStatus,
    PRIORITY_LABELS, TASK_STATUS_LABELS,
} from '../../../core/models/task.model';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
type StatusFilter = TaskStatus | 'ALL';

const STATUS_BADGE: Record<TaskStatus, string> = {
    TODO: 'cp-badge-neutral',
    IN_PROGRESS: 'cp-badge-brand',
    IN_REVIEW: 'cp-badge-warning',
    DONE: 'cp-badge-success',
};
const PRIORITY_BADGE: Record<Priority, string> = {
    LOW: 'cp-badge-neutral',
    MEDIUM: 'cp-badge-brand',
    HIGH: 'cp-badge-warning',
    URGENT: 'cp-badge-danger',
};
const PRIORITY_RANK: Record<Priority, number> = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };

@Component({
    selector: 'app-tasks',
    standalone: true,
    imports: [
        FormsModule, ReactiveFormsModule, RouterLink, NgIconComponent, PageHeaderComponent, StatCardComponent, ModalComponent,
    ],
    template: `
    <section class="animate-fade-in space-y-6">
        <app-page-header [title]="contextTitle()" [subtitle]="contextSubtitle()">
            <div class="flex items-center gap-2">
                <a routerLink="/dashboard/ai"
                   class="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-transparent text-[#5B4FE0] transition hover:bg-[#5B4FE0]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5B4FE0]/50"
                   title="Assistant IA"
                   aria-label="Ouvrir l'assistant IA">
                    <ng-icon name="lucideSparkles" size="20"></ng-icon>
                </a>
                <button class="cp-btn-primary h-9" (click)="openCreate()">
                    <ng-icon name="lucidePlus" size="16"></ng-icon>
                    Nouvelle tâche
                </button>
            </div>
        </app-page-header>

      <!-- KPI row -->
      <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <app-stat-card label="Total" [value]="tasks().length" icon="lucideListTodo"></app-stat-card>
        <app-stat-card label="À faire" [value]="countBy('TODO')" icon="lucideCircleAlert" tone="neutral"></app-stat-card>
        <app-stat-card label="En cours" [value]="countBy('IN_PROGRESS') + countBy('IN_REVIEW')" icon="lucideClock" tone="warning"></app-stat-card>
        <app-stat-card label="Terminées" [value]="countBy('DONE')" icon="lucideCircleCheck" tone="success"></app-stat-card>
      </div>

      <!-- Toolbar + list -->
      <div class="cp-card overflow-hidden">
        <div class="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div class="flex flex-wrap items-center gap-1.5">
            <button class="cp-btn-subtle h-8 px-2.5" [class.cp-nav-active]="statusFilter() === 'ALL'" (click)="statusFilter.set('ALL')">Toutes</button>
            @for (s of statusKeys; track s) {
              <button class="cp-btn-subtle h-8 px-2.5" [class.cp-nav-active]="statusFilter() === s" (click)="statusFilter.set(s)">{{ statusLabel(s) }}</button>
            }
          </div>
          <div class="relative w-full sm:w-64">
            <ng-icon name="lucideSearch" size="15" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-fg"></ng-icon>
            <input type="search" [ngModel]="query()" (ngModelChange)="query.set($event)" placeholder="Rechercher une tâche…" class="cp-input cp-input-has-icon h-9 py-2 text-sm" />
          </div>
        </div>

        <div class="p-5">
          @if (loading()) {
            <div class="space-y-3">
              @for (s of skeletons(); track s) {
                <div class="cp-card p-4"><div class="flex items-center gap-3"><span class="h-9 w-9 animate-pulse rounded-lg bg-surface-2"></span><div class="flex-1 space-y-1.5"><span class="block h-3.5 w-48 animate-pulse rounded bg-surface-2"></span><span class="block h-2.5 w-28 animate-pulse rounded bg-surface-2"></span></div></div></div>
              }
            </div>
          } @else if (error()) {
            <div class="flex flex-col items-center justify-center gap-2 py-12 text-center">
              <span class="flex h-11 w-11 items-center justify-center rounded-full bg-surface-2 text-danger"><ng-icon name="lucideCircleAlert" size="22"></ng-icon></span>
              <p class="text-sm font-medium text-foreground">Impossible de charger les tâches</p>
              <p class="text-xs text-muted-fg">Le task-service est injoignable. Démarrez la stack puis réessayez.</p>
              <button class="cp-btn-subtle mt-2 h-8" (click)="load()"><ng-icon name="lucideRefreshCw" size="15"></ng-icon> Réessayer</button>
            </div>
          } @else if (rows().length > 0) {
            <div class="space-y-3">
              @for (t of rows(); track t.id) {
                <div class="cp-card p-4">
                  <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div class="min-w-0">
                      <div class="flex flex-wrap items-center gap-2">
                        <span [class]="statusBadge(t.status)"><span class="h-1.5 w-1.5 rounded-full" [class]="dot(t.status)"></span>{{ statusLabel(t.status) }}</span>
                        <span [class]="priorityBadge(t.priority)"><ng-icon name="lucideFlag" size="11"></ng-icon>{{ priorityLabel(t.priority) }}</span>
                        <p class="font-semibold text-foreground">{{ t.title }}</p>
                      </div>
                      @if (t.description) { <p class="mt-1.5 text-sm text-muted-fg">{{ t.description }}</p> }
                      <div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-fg">
                        <span class="inline-flex items-center gap-1.5"><ng-icon name="lucideHash" size="13"></ng-icon>Projet #{{ t.projectId }}</span>
                        @if (t.assigneeId) { <span class="inline-flex items-center gap-1.5"><ng-icon name="lucideUserRound" size="13"></ng-icon>Assigné à #{{ t.assigneeId }}</span> }
                        @else { <span class="inline-flex items-center gap-1.5 text-warning"><ng-icon name="lucideUserRound" size="13"></ng-icon>Non assignée</span> }
                        @if (t.dueDate) {
                          <span class="inline-flex items-center gap-1.5" [class.text-danger]="isOverdue(t.dueDate)"><ng-icon name="lucideCalendarDays" size="13"></ng-icon>{{ isOverdue(t.dueDate) ? 'En retard' : 'Échéance' }} {{ fmtDate(t.dueDate) }}</span>
                        }
                      </div>
                    </div>

                    <div class="flex shrink-0 flex-wrap items-center gap-2">
                      <label class="sr-only" [for]="'ts-' + t.id">Statut</label>
                      <select [id]="'ts-' + t.id" [value]="t.status" (change)="changeStatus(t, $any($event.target).value)" class="cp-input h-9 w-auto py-1.5 text-sm">
                        @for (s of statusKeys; track s) { <option [value]="s">{{ statusLabel(s) }}</option> }
                      </select>
                      <button class="cp-btn-subtle h-8" (click)="toggleDetail(t)" [class.cp-nav-active]="expanded() === t.id">
                        <ng-icon name="lucideMessageSquare" size="15"></ng-icon> Détails
                      </button>
                      <button class="cp-btn-icon h-8 w-8 hover:text-danger" (click)="askDelete(t)" title="Supprimer" aria-label="Supprimer">
                        <ng-icon name="lucideTrash2" size="16"></ng-icon>
                      </button>
                    </div>
                  </div>

                  <!-- Detail panel: comments / attachments / history -->
                  @if (expanded() === t.id) {
                    <div class="mt-4 space-y-5 border-t border-border pt-4">
                      @if (detailLoading()) {
                        <div class="space-y-2">@for (s of [0,1,2]; track s) { <span class="block h-8 w-full animate-pulse rounded bg-surface-2"></span> }</div>
                      } @else {
                        <!-- Comments -->
                        <div>
                          <p class="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-fg"><ng-icon name="lucideMessageSquare" size="14"></ng-icon> Commentaires</p>
                          <div class="space-y-2">
                            @for (c of comments(); track c.id) {
                              <div class="rounded-lg bg-surface-2 px-3.5 py-2.5">
                                <div class="flex items-center justify-between text-xs text-muted-fg"><span>Utilisateur #{{ c.authorId }}</span><span>{{ fmt(c.createdAt) }}</span></div>
                                <p class="mt-1 text-sm text-foreground">{{ c.content }}</p>
                              </div>
                            } @empty { <p class="text-xs text-muted-fg">Aucun commentaire.</p> }
                          </div>
                          <form class="mt-2 flex items-end gap-2" [formGroup]="commentForm" (ngSubmit)="addComment(t)">
                            <textarea formControlName="content" rows="1" class="cp-input resize-none" placeholder="Ajouter un commentaire…"></textarea>
                            <button type="submit" class="cp-btn-primary h-9 shrink-0" [disabled]="savingComment()"><ng-icon name="lucideSend" size="15"></ng-icon></button>
                          </form>
                        </div>

                        <!-- Attachments -->
                        <div>
                          <div class="mb-2 flex items-center justify-between">
                            <p class="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-fg"><ng-icon name="lucidePaperclip" size="14"></ng-icon> Pièces jointes</p>
                            <button class="cp-btn-subtle h-7 px-2 text-xs" (click)="showAttach.set(!showAttach())"><ng-icon name="lucidePlus" size="13"></ng-icon> Lier un fichier</button>
                          </div>
                          <div class="space-y-1.5">
                            @for (a of attachments(); track a.id) {
                              <div class="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm">
                                <ng-icon name="lucidePaperclip" size="15" class="text-muted-fg"></ng-icon>
                                <a [href]="a.fileUrl" target="_blank" rel="noopener" class="truncate font-medium text-brand-600 hover:underline dark:text-brand-300">{{ a.fileName }}</a>
                                @if (a.fileSize) { <span class="text-xs text-muted-fg">{{ humanSize(a.fileSize) }}</span> }
                                <button class="cp-btn-icon ml-auto h-7 w-7 hover:text-danger" (click)="deleteAttachment(t, a)" title="Retirer"><ng-icon name="lucideTrash2" size="14"></ng-icon></button>
                              </div>
                            } @empty { <p class="text-xs text-muted-fg">Aucune pièce jointe.</p> }
                          </div>
                          @if (showAttach()) {
                            <form class="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2" [formGroup]="attachForm" (ngSubmit)="addAttachment(t)">
                              <input formControlName="fileName" class="cp-input h-9" placeholder="Nom du fichier" />
                              <input formControlName="fileUrl" class="cp-input h-9" placeholder="URL du fichier" />
                              <input formControlName="fileSize" type="number" min="0" class="cp-input h-9" placeholder="Taille (octets, opt.)" />
                              <div class="flex items-end gap-2">
                                <button type="submit" class="cp-btn-primary h-9" [disabled]="savingAttach()"><ng-icon name="lucidePlus" size="15"></ng-icon> Lier</button>
                                <button type="button" class="cp-btn-ghost h-9" (click)="showAttach.set(false)">Annuler</button>
                              </div>
                            </form>
                          }
                        </div>

                        <!-- History -->
                        <div>
                          <p class="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-fg"><ng-icon name="lucideHistory" size="14"></ng-icon> Historique</p>
                          <ol class="space-y-2">
                            @for (h of history(); track h.id) {
                              <li class="flex gap-2.5 text-xs">
                                <span class="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600"></span>
                                <span class="text-muted-fg"><span class="font-medium text-foreground">{{ h.actionType }}</span> — {{ h.previousValue || '∅' }} → {{ h.newValue || '∅' }} <span class="text-muted-fg/70">(utilisateur #{{ h.userId }}, {{ fmt(h.timestamp) }})</span></span>
                              </li>
                            } @empty { <p class="text-xs text-muted-fg">Aucun événement enregistré.</p> }
                          </ol>
                        </div>
                      }
                    </div>
                  }
                </div>
              }
            </div>
          } @else {
            <div class="flex flex-col items-center justify-center gap-2 py-12 text-center">
              <span class="flex h-11 w-11 items-center justify-center rounded-full bg-surface-2 text-muted-fg"><ng-icon name="lucideInbox" size="22"></ng-icon></span>
              <p class="text-sm font-medium text-foreground">Aucune tâche</p>
              <p class="text-xs text-muted-fg">{{ contextProjectId() ? 'Ce projet n’a pas encore de tâche.' : 'Aucune tâche ne vous est assignée.' }}</p>
              <button class="cp-btn-primary mt-2 h-9" (click)="openCreate()"><ng-icon name="lucidePlus" size="16"></ng-icon> Nouvelle tâche</button>
            </div>
          }
        </div>
      </div>
    </section>

    <!-- Create task modal -->
    <app-modal [open]="showCreate()" title="Nouvelle tâche" (close)="showCreate.set(false)" (backdrop)="showCreate.set(false)">
      <form [formGroup]="form" (ngSubmit)="submitCreate()" class="space-y-4">
        <div>
          <label class="cp-label" for="t-title">Titre</label>
          <input id="t-title" formControlName="title" class="cp-input" [class.cp-error]="invalid('title')" placeholder="Ex. Corriger le bug de connexion" />
          @if (invalid('title')) { <p class="cp-error-text"><ng-icon name="lucideCircleAlert" size="13"></ng-icon>Le titre est requis.</p> }
        </div>
        <div>
          <label class="cp-label" for="t-desc">Description</label>
          <textarea id="t-desc" formControlName="description" rows="2" class="cp-input resize-none" placeholder="Détails, critères d’acceptation…"></textarea>
        </div>

        <!-- Project: readonly in project context, cascade otherwise -->
        @if (contextProjectId(); as pid) {
          <div>
            <label class="cp-label">Projet</label>
            <div class="cp-input flex items-center bg-surface-2 text-muted-fg"><ng-icon name="lucideHash" size="14" class="mr-2"></ng-icon> Projet #{{ pid }}</div>
          </div>
        } @else {
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="cp-label" for="t-ws">Espace</label>
              <select id="t-ws" class="cp-input h-9" [value]="selectedWsId()" (change)="onWsChange($any($event.target).value)">
                <option value="">— Choisir —</option>
                @for (w of wsList(); track w.id) { <option [value]="w.id">{{ w.name }}</option> }
              </select>
            </div>
            <div>
              <label class="cp-label" for="t-prj">Projet</label>
              <select id="t-prj" class="cp-input h-9" [value]="selectedProjectId()" (change)="onProjectChange($any($event.target).value)" [disabled]="!selectedWsId()">
                <option value="">— Choisir —</option>
                @for (p of projList(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }
              </select>
            </div>
          </div>
        }

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="cp-label" for="t-status">Statut</label>
            <select id="t-status" formControlName="status" class="cp-input h-9">
              @for (s of statusKeys; track s) { <option [value]="s">{{ statusLabel(s) }}</option> }
            </select>
          </div>
          <div>
            <label class="cp-label" for="t-prio">Priorité</label>
            <select id="t-prio" formControlName="priority" class="cp-input h-9">
              @for (p of priorityKeys; track p) { <option [value]="p">{{ priorityLabel(p) }}</option> }
            </select>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="cp-label" for="t-due">Échéance</label>
            <input id="t-due" type="date" formControlName="dueDate" class="cp-input h-9" />
          </div>
          <div>
            <label class="cp-label" for="t-asg">Assigné à (ID, opt.)</label>
            <input id="t-asg" type="number" min="1" formControlName="assigneeId" class="cp-input h-9" placeholder="Laisser vide pour vous" />
          </div>
        </div>
        <p class="cp-hint">Vous serez le créateur ({{ auth.fullName() }}). Laissez « Assigné à » vide pour vous assigner la tâche.</p>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" class="cp-btn-ghost h-9" (click)="showCreate.set(false)">Annuler</button>
          <button type="submit" class="cp-btn-primary h-9" [disabled]="saving()">
            @if (saving()) { <span class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span> Création… }
            @else { Créer la tâche <ng-icon name="lucideArrowRight" size="16"></ng-icon> }
          </button>
        </div>
      </form>
    </app-modal>

    <!-- Delete confirmation -->
    <app-modal [open]="!!pendingDelete()" title="Supprimer la tâche" (close)="pendingDelete.set(null)" (backdrop)="pendingDelete.set(null)">
      @if (pendingDelete(); as t) {
        <div class="space-y-4">
          <p class="text-sm text-foreground">Supprimer la tâche <span class="font-semibold">{{ t.title }}</span>&nbsp;? Ses commentaires et pièces jointes seront perdus. Action irréversible.</p>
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
export class TasksComponent implements OnInit {
    private readonly fb = inject(FormBuilder);
    private readonly route = inject(ActivatedRoute);
    private readonly taskService = inject(TaskService);
    private readonly projectService = inject(ProjectService);
    readonly auth = inject(AuthService);
    private readonly toast = inject(ToastService);

    readonly statusKeys = Object.keys(TASK_STATUS_LABELS) as TaskStatus[];
    readonly priorityKeys = Object.keys(PRIORITY_LABELS) as Priority[];

    private readonly _tasks = signal<Task[]>([]);
    readonly tasks = this._tasks.asReadonly();
    readonly loading = signal(true);
    readonly error = signal(false);
    readonly skeletons = signal([0, 1, 2, 3, 4]);
    readonly query = signal('');
    readonly statusFilter = signal<StatusFilter>('ALL');

    readonly contextProjectId = signal<number | null>(null);

    // Detail panel
    readonly expanded = signal<number | null>(null);
    readonly detailLoading = signal(false);
    readonly comments = signal<Comment[]>([]);
    readonly attachments = signal<Attachment[]>([]);
    readonly history = signal<TaskHistory[]>([]);
    readonly showAttach = signal(false);
    readonly savingComment = signal(false);
    readonly savingAttach = signal(false);

    // Create modal
    readonly showCreate = signal(false);
    readonly saving = signal(false);
    readonly pendingDelete = signal<Task | null>(null);
    readonly deleting = signal(false);
    readonly wsList = signal<Workspace[]>([]);
    readonly projList = signal<Project[]>([]);
    readonly selectedWsId = signal<number | null>(null);
    readonly selectedProjectId = signal<number | null>(null);

    readonly form = this.fb.nonNullable.group({
        title: ['', [Validators.required]],
        description: [''],
        status: ['TODO' as TaskStatus],
        priority: ['MEDIUM' as Priority],
        dueDate: [''],
        assigneeId: [''],
    });

    readonly commentForm = this.fb.nonNullable.group({ content: ['', Validators.required] });
    readonly attachForm = this.fb.nonNullable.group({
        fileName: ['', Validators.required],
        fileUrl: ['', Validators.required],
        fileSize: [''],
    });

    readonly rows = computed(() => {
        const q = this.query().trim().toLowerCase();
        const f = this.statusFilter();
        return this._tasks()
            .filter((t) => (f === 'ALL' ? true : t.status === f))
            .filter((t) => (q ? `${t.title} ${t.description ?? ''}`.toLowerCase().includes(q) : true))
            .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || a.id - b.id);
    });

    readonly contextTitle = computed(() => (this.contextProjectId() ? 'Tâches du projet' : 'Mes tâches'));
    readonly contextSubtitle = computed(() =>
        this.contextProjectId()
            ? `Projet #${this.contextProjectId()} — toutes les tâches liées.`
            : 'Tâches qui vous sont assignées, tous projets confondus.',
    );

    readonly countLabel = computed(() => {
        if (this.loading()) return 'Chargement…';
        const n = this.rows().length;
        return `${n} tâche${n > 1 ? 's' : ''}`;
    });

    ngOnInit(): void {
        this.route.queryParamMap.subscribe((pm) => {
            const raw = pm.get('project');
            const id = raw ? Number(raw) : NaN;
            this.contextProjectId.set(!Number.isNaN(id) && id > 0 ? id : null);
            this.load();
        });
    }

    load(): void {
        this.loading.set(true);
        this.error.set(false);
        const pid = this.contextProjectId();
        const me = this.auth.currentUser()?.id;
        const stream = pid
            ? this.taskService.listTasksByProject(pid)
            : me
                ? this.taskService.listTasksByAssignee(me)
                : null;
        if (!stream) { this.loading.set(false); this.error.set(true); return; }
        stream.subscribe({
            next: (list) => { this._tasks.set(list); this.loading.set(false); },
            error: () => { this._tasks.set([]); this.loading.set(false); this.error.set(true); },
        });
    }

    countBy(s: TaskStatus): number {
        return this._tasks().filter((t) => t.status === s).length;
    }

    // ---- Detail ----

    toggleDetail(t: Task): void {
        if (this.expanded() === t.id) { this.expanded.set(null); return; }
        this.expanded.set(t.id);
        this.detailLoading.set(true);
        this.comments.set([]); this.attachments.set([]); this.history.set([]);
        this.showAttach.set(false);
        forkJoin({
            comments: this.taskService.listComments(t.id),
            attachments: this.taskService.listAttachments(t.id),
            history: this.taskService.listHistory(t.id),
        }).subscribe({
            next: (r) => {
                this.comments.set(r.comments);
                this.attachments.set(r.attachments);
                this.history.set(r.history);
                this.detailLoading.set(false);
            },
            error: () => { this.detailLoading.set(false); this.toast.error('Détails indisponibles.'); },
        });
    }

    changeStatus(t: Task, status: TaskStatus): void {
        if (status === t.status) return;
        const me = this.auth.currentUser()?.id;
        if (!me) { this.toast.error('Session expirée.'); return; }
        this.taskService.updateStatus(t.id, status, me).subscribe({
            next: (updated) => { this.patch(t.id, updated); this.toast.success(`Statut : ${this.statusLabel(status)}.`); },
            error: () => this.toast.error('Statut inchangé.'),
        });
    }

    addComment(t: Task): void {
        if (this.commentForm.invalid) { this.commentForm.markAllAsTouched(); return; }
        const me = this.auth.currentUser()?.id;
        if (!me) { this.toast.error('Session expirée.'); return; }
        const content = this.commentForm.getRawValue().content;
        this.savingComment.set(true);
        this.taskService.addComment(t.id, { content, authorId: me }).subscribe({
            next: (c) => {
                this.savingComment.set(false);
                this.comments.update((list) => [...list, c]);
                this.commentForm.reset({ content: '' });
            },
            error: () => { this.savingComment.set(false); this.toast.error('Commentaire non ajouté.'); },
        });
    }

    addAttachment(t: Task): void {
        if (this.attachForm.invalid) { this.attachForm.markAllAsTouched(); return; }
        const me = this.auth.currentUser()?.id;
        if (!me) { this.toast.error('Session expirée.'); return; }
        const v = this.attachForm.getRawValue();
        this.savingAttach.set(true);
        this.taskService.addAttachment(t.id, {
            fileName: v.fileName, fileUrl: v.fileUrl, uploadedBy: me,
            fileSize: v.fileSize ? Number(v.fileSize) : undefined,
        }).subscribe({
            next: (a) => {
                this.savingAttach.set(false);
                this.attachments.update((list) => [...list, a]);
                this.attachForm.reset({ fileName: '', fileUrl: '', fileSize: '' });
                this.showAttach.set(false);
            },
            error: () => { this.savingAttach.set(false); this.toast.error('Pièce jointe non ajoutée.'); },
        });
    }

    deleteAttachment(t: Task, a: Attachment): void {
        this.taskService.deleteAttachment(a.id).subscribe({
            next: () => { this.attachments.update((list) => list.filter((x) => x.id !== a.id)); this.toast.success('Pièce jointe retirée.'); },
            error: () => this.toast.error('Suppression impossible.'),
        });
    }

    // ---- Create ----

    openCreate(): void {
        this.form.reset({ title: '', description: '', status: 'TODO', priority: 'MEDIUM', dueDate: '', assigneeId: '' });
        this.selectedWsId.set(null);
        this.selectedProjectId.set(null);
        this.projList.set([]);
        if (!this.contextProjectId() && this.wsList().length === 0) {
            this.projectService.listWorkspaces().subscribe({ next: (w) => this.wsList.set(w), error: () => this.wsList.set([]) });
        }
        this.showCreate.set(true);
    }

    onWsChange(value: string): void {
        const id = Number(value);
        this.selectedWsId.set(!Number.isNaN(id) && id > 0 ? id : null);
        this.selectedProjectId.set(null);
        this.projList.set([]);
        if (this.selectedWsId()) {
            this.projectService.listProjectsByWorkspace(this.selectedWsId()!).subscribe({
                next: (p) => this.projList.set(p),
                error: () => this.projList.set([]),
            });
        }
    }

    onProjectChange(value: string): void {
        const id = Number(value);
        this.selectedProjectId.set(!Number.isNaN(id) && id > 0 ? id : null);
    }

    submitCreate(): void {
        if (this.form.invalid) { this.form.markAllAsTouched(); return; }
        const projectId = this.contextProjectId() ?? this.selectedProjectId();
        if (!projectId) { this.toast.error('Sélectionnez un projet.'); return; }
        const me = this.auth.currentUser()?.id;
        if (!me) { this.toast.error('Session expirée.'); return; }
        const v = this.form.getRawValue();
        const assigneeRaw = v.assigneeId ? Number(v.assigneeId) : NaN;
        const req: TaskRequest = {
            title: v.title,
            description: v.description || undefined,
            status: v.status,
            priority: v.priority,
            dueDate: v.dueDate || undefined,
            projectId,
            creatorId: me,
            assigneeId: !Number.isNaN(assigneeRaw) && assigneeRaw > 0 ? assigneeRaw : me,
        };
        this.saving.set(true);
        this.taskService.createTask(req).subscribe({
            next: (task) => {
                this.saving.set(false);
                this.showCreate.set(false);
                // Only surface the task when it belongs to the current view.
                if (this.contextProjectId() === null) {
                    // "Mes tâches" view: show only if assigned to me.
                    if (task.assigneeId === me) this._tasks.update((l) => [task, ...l]);
                } else {
                    this._tasks.update((l) => [task, ...l]);
                }
                this.toast.success(`Tâche « ${task.title} » créée.`);
            },
            error: (e: HttpErrorResponse) => { this.saving.set(false); this.toast.error(this.extract(e, 'Création impossible.')); },
        });
    }

    askDelete(t: Task): void { this.pendingDelete.set(t); }

    confirmDelete(): void {
        const t = this.pendingDelete();
        if (!t) return;
        this.deleting.set(true);
        this.taskService.deleteTask(t.id).subscribe({
            next: () => {
                this.deleting.set(false);
                this.pendingDelete.set(null);
                this._tasks.update((l) => l.filter((x) => x.id !== t.id));
                if (this.expanded() === t.id) this.expanded.set(null);
                this.toast.success('Tâche supprimée.');
            },
            error: () => { this.deleting.set(false); this.toast.error('Suppression impossible.'); },
        });
    }

    // ---- Helpers ----

    statusLabel(s: TaskStatus): string { return TASK_STATUS_LABELS[s]; }
    priorityLabel(p: Priority): string { return PRIORITY_LABELS[p]; }
    statusBadge(s: TaskStatus): string { return STATUS_BADGE[s]; }
    priorityBadge(p: Priority): string { return PRIORITY_BADGE[p]; }
    dot(s: TaskStatus): string {
        return s === 'TODO' ? 'bg-muted-fg' : s === 'DONE' ? 'bg-success' : s === 'IN_REVIEW' ? 'bg-warning' : 'bg-brand-600';
    }

    isOverdue(iso: string): boolean {
        return new Date(iso + 'T00:00:00').getTime() < new Date(new Date().toDateString()).getTime();
    }

    humanSize(bytes: number): string {
        if (bytes < 1024) return `${bytes} o`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
        return `${(bytes / 1024 / 1024).toFixed(1)} Mo`;
    }

    invalid(field: string): boolean {
        const c = this.form.get(field);
        return !!c && c.invalid && (c.dirty || c.touched);
    }

    fmtDate(iso: string): string { return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }); }
    fmt(iso: string): string { return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }

    private patch(id: number, updated: Task): void {
        this._tasks.update((l) => l.map((t) => (t.id === id ? { ...t, ...updated } : t)));
    }

    private extract(err: HttpErrorResponse, fallback: string): string {
        if (err.status === 0) return 'Serveur injoignable. Démarrez la stack ou ajustez proxy.conf.json.';
        if (typeof err.error === 'string' && err.error) return err.error;
        if (err.error?.message) return err.error.message;
        return fallback;
    }
}
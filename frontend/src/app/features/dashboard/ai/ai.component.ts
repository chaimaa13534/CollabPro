import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { NgIconComponent } from '@ng-icons/core';
import { AiService } from '../../../core/services/ai.service';
import { ToastService } from '../../../shared/components/toast/toast.service';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { GeneratedTaskProposal, ProjectAssistantResponse } from '../../../core/models/ai.model';
import { Priority, PRIORITY_LABELS } from '../../../core/models/task.model';

const PRIORITY_BADGE: Record<Priority, string> = {
  LOW: 'cp-badge-neutral',
  MEDIUM: 'cp-badge-brand',
  HIGH: 'cp-badge-warning',
  URGENT: 'cp-badge-danger',
};

/**
 * Assistant IA : deux fonctionnalités côté task-service (Ollama).
 *  - Générer des tâches à partir d'une description de projet (POST /api/tasks/ai/generate).
 *  - Poser une question sur les tâches réelles d'un projet (POST /api/tasks/ai/ask).
 * Les deux appels peuvent prendre 10–60 s (LLM local) : un état loading est affiché.
 */
@Component({
  selector: 'app-ai',
  standalone: true,
  imports: [FormsModule, NgIconComponent, PageHeaderComponent],
  template: `
    <section class="animate-fade-in space-y-6">
      <app-page-header
        title="Assistant IA"
        subtitle="Générez des tâches et posez des questions sur vos projets (Ollama local)."
      ></app-page-header>

      <div class="grid gap-6 lg:grid-cols-2">
        <!-- Générer des tâches -->
        <div class="cp-card space-y-4 p-5">
          <div class="flex items-center gap-2">
            <ng-icon name="lucideSparkles" size="20"></ng-icon>
            <h2 class="text-base font-semibold text-foreground">Générer des tâches</h2>
          </div>
          <p class="text-sm text-muted-fg">
            Décrivez un projet, l'IA propose des tâches concrètes (non enregistrées).
          </p>
          <textarea
            class="cp-input min-h-[120px]"
            [(ngModel)]="genDescription"
            placeholder="Ex : Application de gestion de bibliothèque avec catalogage, prêts, retours et pénalités..."
          ></textarea>
          <div class="flex gap-3">
            <label class="flex-1 text-sm">
              <span class="mb-1 block text-muted-fg">Projet ID (optionnel)</span>
              <input class="cp-input" type="number" [(ngModel)]="genProjectId" placeholder="N/A" />
            </label>
            <label class="w-28 text-sm">
              <span class="mb-1 block text-muted-fg">Max tâches</span>
              <input class="cp-input" type="number" min="1" max="8" [(ngModel)]="genMaxTasks" />
            </label>
          </div>
          <button class="cp-btn-primary h-9" (click)="generate()" [disabled]="genLoading()">
            <ng-icon name="lucideSparkles" size="16"></ng-icon>
            {{ genLoading() ? 'Génération…' : 'Générer' }}
          </button>

          @if (genLoading()) {
            <p class="text-sm text-muted-fg">L'appel au LLM peut prendre 10–60 s…</p>
          }
          @if (proposals().length) {
            <ul class="space-y-3">
              @for (p of proposals(); track p.title) {
                <li class="rounded-lg border border-border p-3">
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-medium text-foreground">{{ p.title }}</span>
                    <span class="cp-badge {{ PRIORITY_BADGE[p.priority] }}">{{ PRIORITY_LABELS[p.priority] }}</span>
                  </div>
                  @if (p.description) {
                    <p class="mt-1 text-sm text-muted-fg">{{ p.description }}</p>
                  }
                  @if (p.subtasks.length) {
                    <ul class="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-fg">
                      @for (s of p.subtasks; track s.title) {
                        <li><span class="font-medium text-foreground">{{ s.title }}</span> — {{ s.description }}</li>
                      }
                    </ul>
                  }
                </li>
              }
            </ul>
          }
        </div>

        <!-- Assistant projet -->
        <div class="cp-card space-y-4 p-5">
          <div class="flex items-center gap-2">
            <ng-icon name="lucideMessageSquare" size="20"></ng-icon>
            <h2 class="text-base font-semibold text-foreground">Assistant projet</h2>
          </div>
          <p class="text-sm text-muted-fg">
            Posez une question : l'IA répond à partir des tâches réelles du projet.
          </p>
          <label class="block text-sm">
            <span class="mb-1 block text-muted-fg">Projet ID</span>
            <input class="cp-input" type="number" [(ngModel)]="askProjectId" placeholder="1" />
          </label>
          <textarea
            class="cp-input min-h-[120px]"
            [(ngModel)]="askQuestion"
            placeholder="Ex : Quelles tâches sont en retard ? Combien reste-t-il à faire ?"
          ></textarea>
          <button class="cp-btn-primary h-9" (click)="ask()" [disabled]="askLoading()">
            <ng-icon name="lucideSend" size="16"></ng-icon>
            {{ askLoading() ? 'Analyse…' : 'Demander' }}
          </button>

          @if (askLoading()) {
            <p class="text-sm text-muted-fg">Analyse des tâches et génération de la réponse…</p>
          }
          @if (answer()) {
            <div class="rounded-lg border border-border bg-muted/30 p-3">
              <p class="whitespace-pre-wrap text-sm text-foreground">{{ answer() }}</p>
              <p class="mt-2 text-xs text-muted-fg">{{ answerTasksAnalyzed() }} tâche(s) analysée(s).</p>
              @if (referenced().length) {
                <p class="mt-1 text-xs text-muted-fg">Tâches référencées : {{ referenced().join(', ') }}</p>
              }
            </div>
          }
        </div>
      </div>
    </section>
  `,
})
export class AiComponent {
  private readonly ai = inject(AiService);
  private readonly toast = inject(ToastService);

  readonly PRIORITY_BADGE = PRIORITY_BADGE;
  readonly PRIORITY_LABELS = PRIORITY_LABELS;

  // ---- Generate ----
  genDescription = '';
  genProjectId: number | null = null;
  genMaxTasks = 5;
  readonly genLoading = signal(false);
  readonly proposals = signal<GeneratedTaskProposal[]>([]);

  // ---- Ask ----
  askProjectId: number | null = null;
  askQuestion = '';
  readonly askLoading = signal(false);
  readonly answer = signal('');
  readonly answerTasksAnalyzed = signal(0);
  readonly referenced = signal<string[]>([]);

  generate(): void {
    if (!this.genDescription.trim()) {
      this.toast.error('Décrivez le projet avant de générer.');
      return;
    }
    this.genLoading.set(true);
    this.proposals.set([]);
    this.ai
      .generateTasks({
        projectId: this.genProjectId ?? undefined,
        projectDescription: this.genDescription,
        maxTasks: this.genMaxTasks,
      })
      .subscribe({
        next: (list) => {
          this.proposals.set(list);
          this.genLoading.set(false);
          this.toast.success(`${list.length} tâche(s) proposée(s).`);
        },
        error: (e: HttpErrorResponse) => {
          this.genLoading.set(false);
          this.toast.error(this.errorMessage(e));
        },
      });
  }

  ask(): void {
    if (this.askProjectId == null) {
      this.toast.error("Renseignez l'identifiant du projet.");
      return;
    }
    if (!this.askQuestion.trim()) {
      this.toast.error('Saisissez une question.');
      return;
    }
    this.askLoading.set(true);
    this.answer.set('');
    this.ai
      .askProjectAssistant({ projectId: this.askProjectId, question: this.askQuestion })
      .subscribe({
        next: (res: ProjectAssistantResponse) => {
          this.answer.set(res.answer);
          this.answerTasksAnalyzed.set(res.tasksAnalyzed);
          this.referenced.set(res.referencedTaskTitles ?? []);
          this.askLoading.set(false);
        },
        error: (e: HttpErrorResponse) => {
          this.askLoading.set(false);
          this.toast.error(this.errorMessage(e));
        },
      });
  }

  private errorMessage(e: HttpErrorResponse): string {
    if (e.status === 0) return 'Serveur injoignable (task-service démarré ?).';
    if (e.status === 502 || e.status === 504) return "Ollama ne répond pas dans le délai (vérifiez qu'il tourne).";
    return e.error?.detail || e.message || "Erreur lors de l'appel IA.";
  }
}

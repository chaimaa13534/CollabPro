import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AskProjectAssistantRequest,
  GenerateTasksRequest,
  GeneratedTaskProposal,
  ProjectAssistantResponse,
} from '../models/ai.model';

/**
 * HTTP client for the AI endpoints exposed by task-service through the
 * api-gateway ({@code /api/tasks/ai/**}). The JWT bearer header is attached by
 * {@code authInterceptor}; callers need not handle auth.
 *
 * <p>Both calls hit a local Ollama server (configurable in task-service) and can
 * take 10–60 s — the UI shows a loading state.
 */
@Injectable({ providedIn: 'root' })
export class AiService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/tasks/ai`;

  /** Asks the LLM to propose tasks from a project description (JSON mode). */
  generateTasks(req: GenerateTasksRequest): Observable<GeneratedTaskProposal[]> {
    return this.http.post<GeneratedTaskProposal[]>(`${this.base}/generate`, req);
  }

  /** Asks the LLM a question about a project's tasks (lightweight RAG). */
  askProjectAssistant(req: AskProjectAssistantRequest): Observable<ProjectAssistantResponse> {
    return this.http.post<ProjectAssistantResponse>(`${this.base}/ask`, req);
  }
}

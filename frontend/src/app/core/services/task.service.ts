import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
    Attachment,
    AttachmentRequest,
    Comment,
    CommentRequest,
    Task,
    TaskHistory,
    TaskRequest,
    TaskStatus,
} from '../models/task.model';

/**
 * Thin HTTP client for task-service, reached through the api-gateway
 * ({@code /api/tasks/**}). The JWT bearer header is attached by
 * {@code authInterceptor}; callers need not handle auth.
 */
@Injectable({ providedIn: 'root' })
export class TaskService {
    private readonly http = inject(HttpClient);
    private readonly base = `${environment.apiUrl}/tasks`;

    // ---- Tasks ----

    createTask(req: TaskRequest): Observable<Task> {
        return this.http.post<Task>(this.base, req);
    }

    getTask(id: number): Observable<Task> {
        return this.http.get<Task>(`${this.base}/${id}`);
    }

    /** Tasks assigned to a given user — used for the "Mes tâches" view. */
    listTasksByAssignee(assigneeId: number): Observable<Task[]> {
        return this.http.get<Task[]>(`${this.base}/assignee/${assigneeId}`);
    }

    /** Every task attached to a project, regardless of assignee. */
    listTasksByProject(projectId: number): Observable<Task[]> {
        return this.http.get<Task[]>(`${this.base}/project/${projectId}`);
    }

    listTasksByProjectAndStatus(projectId: number, status: TaskStatus): Observable<Task[]> {
        const params = new HttpParams().set('status', status);
        return this.http.get<Task[]>(`${this.base}/project/${projectId}/status`, { params });
    }

    updateTask(id: number, req: TaskRequest, actorUserId?: number): Observable<Task> {
        let params = new HttpParams();
        if (actorUserId != null) params = params.set('actorUserId', actorUserId);
        return this.http.put<Task>(`${this.base}/${id}`, req, { params });
    }

    updateStatus(id: number, status: TaskStatus, userId: number): Observable<Task> {
        const params = new HttpParams().set('status', status).set('userId', userId);
        return this.http.patch<Task>(`${this.base}/${id}/status`, null, { params });
    }

    /** Pass {@code assigneeId = null} to unassign (backend treats null as "no one"). */
    assign(id: number, assigneeId: number | null, userId: number): Observable<Task> {
        let params = new HttpParams().set('userId', userId);
        if (assigneeId != null) params = params.set('assigneeId', assigneeId);
        return this.http.patch<Task>(`${this.base}/${id}/assign`, null, { params });
    }

    deleteTask(id: number): Observable<void> {
        return this.http.delete<void>(`${this.base}/${id}`);
    }

    // ---- Comments ----

    listComments(taskId: number): Observable<Comment[]> {
        return this.http.get<Comment[]>(`${this.base}/${taskId}/comments`);
    }

    addComment(taskId: number, req: CommentRequest): Observable<Comment> {
        return this.http.post<Comment>(`${this.base}/${taskId}/comments`, req);
    }

    editComment(commentId: number, req: CommentRequest): Observable<Comment> {
        return this.http.put<Comment>(`${this.base}/comments/${commentId}`, req);
    }

    deleteComment(commentId: number): Observable<void> {
        return this.http.delete<void>(`${this.base}/comments/${commentId}`);
    }

    // ---- Attachments ----

    listAttachments(taskId: number): Observable<Attachment[]> {
        return this.http.get<Attachment[]>(`${this.base}/${taskId}/attachments`);
    }

    addAttachment(taskId: number, req: AttachmentRequest): Observable<Attachment> {
        return this.http.post<Attachment>(`${this.base}/${taskId}/attachments`, req);
    }

    deleteAttachment(attachmentId: number): Observable<void> {
        return this.http.delete<void>(`${this.base}/attachments/${attachmentId}`);
    }

    // ---- History ----

    listHistory(taskId: number): Observable<TaskHistory[]> {
        return this.http.get<TaskHistory[]>(`${this.base}/${taskId}/history`);
    }
}

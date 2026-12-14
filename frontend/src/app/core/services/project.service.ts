import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
    Project,
    ProjectMember,
    ProjectMemberRequest,
    ProjectRequest,
    ProjectStatus,
    Workspace,
    WorkspaceRequest,
} from '../models/project.model';

/**
 * Thin HTTP client for project-service, reached through the api-gateway
 * ({@code /api/workspaces/**} and {@@code /api/projects/**}). The JWT bearer
 * header is attached by {@code authInterceptor}; callers need not handle auth.
 */
@Injectable({ providedIn: 'root' })
export class ProjectService {
    private readonly http = inject(HttpClient);
    private readonly workspaces = `${environment.apiUrl}/workspaces`;
    private readonly projects = `${environment.apiUrl}/projects`;

    // ---- Workspaces ----

    listWorkspaces(): Observable<Workspace[]> {
        return this.http.get<Workspace[]>(this.workspaces);
    }

    listWorkspacesByOwner(ownerId: number): Observable<Workspace[]> {
        return this.http.get<Workspace[]>(`${this.workspaces}/owner/${ownerId}`);
    }

    getWorkspace(id: number): Observable<Workspace> {
        return this.http.get<Workspace>(`${this.workspaces}/${id}`);
    }

    createWorkspace(req: WorkspaceRequest): Observable<Workspace> {
        return this.http.post<Workspace>(this.workspaces, req);
    }

    updateWorkspace(id: number, req: WorkspaceRequest): Observable<Workspace> {
        return this.http.put<Workspace>(`${this.workspaces}/${id}`, req);
    }

    deleteWorkspace(id: number): Observable<void> {
        return this.http.delete<void>(`${this.workspaces}/${id}`);
    }

    // ---- Projects (scoped to a workspace) ----

    listProjectsByWorkspace(workspaceId: number): Observable<Project[]> {
        return this.http.get<Project[]>(`${this.workspaces}/${workspaceId}/projects`);
    }

    createProject(workspaceId: number, req: ProjectRequest): Observable<Project> {
        return this.http.post<Project>(`${this.workspaces}/${workspaceId}/projects`, req);
    }

    // ---- Projects (direct) ----

    getProject(id: number): Observable<Project> {
        return this.http.get<Project>(`${this.projects}/${id}`);
    }

    updateProject(id: number, req: ProjectRequest): Observable<Project> {
        return this.http.put<Project>(`${this.projects}/${id}`, req);
    }

    updateProjectStatus(id: number, status: ProjectStatus): Observable<Project> {
        const params = new HttpParams().set('status', status);
        return this.http.patch<Project>(`${this.projects}/${id}/status`, null, { params });
    }

    deleteProject(id: number): Observable<void> {
        return this.http.delete<void>(`${this.projects}/${id}`);
    }

    // ---- Project members ----

    listMembers(projectId: number): Observable<ProjectMember[]> {
        return this.http.get<ProjectMember[]>(`${this.projects}/${projectId}/members`);
    }

    addMember(projectId: number, req: ProjectMemberRequest): Observable<ProjectMember> {
        return this.http.post<ProjectMember>(`${this.projects}/${projectId}/members`, req);
    }

    updateMemberRole(projectId: number, userId: number, role: string): Observable<ProjectMember> {
        const params = new HttpParams().set('role', role);
        return this.http.patch<ProjectMember>(
            `${this.projects}/${projectId}/members/${userId}`,
            null,
            { params },
        );
    }

    removeMember(projectId: number, userId: number): Observable<void> {
        return this.http.delete<void>(`${this.projects}/${projectId}/members/${userId}`);
    }
}

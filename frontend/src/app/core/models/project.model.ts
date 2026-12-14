/** Mirrors project-service DTOs (com.collaborapro.projectservice.dto / enums). */

export type ProjectStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

/** French labels for the {@link ProjectStatus} enum, used in selects and badges. */
export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  PENDING: 'En attente',
  IN_PROGRESS: 'En cours',
  COMPLETED: 'Terminé',
  CANCELLED: 'Annulé',
};

export interface Workspace {
  id: number;
  name: string;
  description?: string;
  ownerId: number;
  createdAt: string;
  projectCount: number;
}

export interface WorkspaceRequest {
  name: string;
  description?: string;
  ownerId: number;
}

export interface ProjectMember {
  id: number;
  userId: number;
  projectRole: string;
  joinedAt: string;
}

export interface ProjectMemberRequest {
  userId: number;
  projectRole: string;
}

export interface Project {
  id: number;
  name: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  status: ProjectStatus;
  workspaceId: number;
  members?: ProjectMember[];
}

export interface ProjectRequest {
  name: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  status?: ProjectStatus;
}

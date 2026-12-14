/** Mirrors task-service DTOs (com.collaborapro.taskservice.dto / enums). */

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: 'À faire',
  IN_PROGRESS: 'En cours',
  IN_REVIEW: 'En revue',
  DONE: 'Terminée',
};

export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export const PRIORITY_LABELS: Record<Priority, string> = {
  LOW: 'Basse',
  MEDIUM: 'Moyenne',
  HIGH: 'Haute',
  URGENT: 'Urgente',
};

export interface Comment {
  id: number;
  content: string;
  authorId: number;
  createdAt: string;
}

export interface CommentRequest {
  content: string;
  authorId: number;
}

export interface Attachment {
  id: number;
  fileName: string;
  fileUrl: string;
  uploadedBy: number;
  fileSize?: number;
  uploadedAt: string;
}

export interface AttachmentRequest {
  fileName: string;
  fileUrl: string;
  uploadedBy: number;
  fileSize?: number;
}

export interface TaskHistory {
  id: number;
  actionType: string;
  previousValue?: string;
  newValue?: string;
  userId: number;
  timestamp: string;
}

export interface Task {
  id: number;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: Priority;
  dueDate?: string;
  projectId: number;
  assigneeId?: number;
  creatorId: number;
  comments?: Comment[];
  attachments?: Attachment[];
  history?: TaskHistory[];
}

export interface TaskRequest {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: Priority;
  dueDate?: string;
  projectId: number;
  assigneeId?: number;
  creatorId: number;
}

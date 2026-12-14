/** Mirrors task-service AI DTOs (com.collaborapro.taskservice.dto). */
import { Priority } from './task.model';

export interface GenerateTasksRequest {
  projectId?: number;
  projectDescription: string;
  maxTasks?: number;
}

export interface SubtaskProposal {
  title: string;
  description: string;
}

export interface GeneratedTaskProposal {
  title: string;
  description: string;
  priority: Priority;
  subtasks: SubtaskProposal[];
}

export interface AskProjectAssistantRequest {
  projectId: number;
  question: string;
}

export interface ProjectAssistantResponse {
  answer: string;
  tasksAnalyzed: number;
  referencedTaskTitles: string[];
}

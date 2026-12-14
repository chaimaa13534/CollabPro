package com.collaborapro.taskservice.service;

import com.collaborapro.taskservice.dto.AttachmentRequest;
import com.collaborapro.taskservice.dto.AttachmentResponse;
import com.collaborapro.taskservice.dto.CommentRequest;
import com.collaborapro.taskservice.dto.CommentResponse;
import com.collaborapro.taskservice.dto.TaskHistoryResponse;
import com.collaborapro.taskservice.dto.TaskRequest;
import com.collaborapro.taskservice.dto.TaskResponse;
import com.collaborapro.taskservice.entities.Comment;
import com.collaborapro.taskservice.entities.FileAttachment;
import com.collaborapro.taskservice.entities.Task;
import com.collaborapro.taskservice.entities.TaskHistory;
import com.collaborapro.taskservice.enums.TaskStatus;
import com.collaborapro.taskservice.exceptions.ResourceNotFoundException;
import com.collaborapro.taskservice.mapper.TaskMapper;
import com.collaborapro.taskservice.repos.CommentRepository;
import com.collaborapro.taskservice.repos.FileAttachmentRepository;
import com.collaborapro.taskservice.repos.TaskHistoryRepository;
import com.collaborapro.taskservice.repos.TaskRepository;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Task, comment, attachment and audit-history operations. Each mutating action
 * records a {@link TaskHistory} entry so the timeline of a task is auditable.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class TaskService {

    private final TaskRepository taskRepository;
    private final CommentRepository commentRepository;
    private final FileAttachmentRepository fileAttachmentRepository;
    private final TaskHistoryRepository taskHistoryRepository;
    private final TaskMapper taskMapper;

    // ---- Tasks ----

    public TaskResponse createTask(TaskRequest requestDTO) {
        Task task = taskMapper.toEntity(requestDTO);
        Task savedTask = taskRepository.save(task);
        recordHistory(savedTask, "CREATION", null, savedTask.getTitle(), savedTask.getCreatorId());
        return taskMapper.toResponse(savedTask);
    }

    @Transactional(readOnly = true)
    public TaskResponse getTaskById(Long taskId) {
        return taskMapper.toResponse(findTaskOrThrow(taskId));
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> getTasksByProject(Long projectId) {
        return taskRepository.findByProjectId(projectId).stream()
                .map(taskMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> getTasksByAssignee(Long assigneeId) {
        return taskRepository.findByAssigneeId(assigneeId).stream()
                .map(taskMapper::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> getTasksByProjectAndStatus(Long projectId, TaskStatus status) {
        return taskRepository.findByProjectIdAndStatus(projectId, status).stream()
                .map(taskMapper::toResponse)
                .collect(Collectors.toList());
    }

    public TaskResponse updateTask(Long taskId, TaskRequest requestDTO, Long actorUserId) {
        Task existing = findTaskOrThrow(taskId);
        Long actor = actorUserId != null ? actorUserId : existing.getCreatorId();

        if (requestDTO.getTitle() != null) {
            existing.setTitle(requestDTO.getTitle());
        }
        if (requestDTO.getDescription() != null) {
            existing.setDescription(requestDTO.getDescription());
        }
        if (requestDTO.getDueDate() != null) {
            existing.setDueDate(requestDTO.getDueDate());
        }
        if (requestDTO.getPriority() != null && existing.getPriority() != requestDTO.getPriority()) {
            String oldPriority = existing.getPriority().name();
            existing.setPriority(requestDTO.getPriority());
            recordHistory(existing, "PRIORITY_CHANGE", oldPriority, requestDTO.getPriority().name(), actor);
        }
        if (requestDTO.getStatus() != null && existing.getStatus() != requestDTO.getStatus()) {
            String oldStatus = existing.getStatus().name();
            existing.setStatus(requestDTO.getStatus());
            recordHistory(existing, "STATUS_CHANGE", oldStatus, requestDTO.getStatus().name(), actor);
        }
        if (requestDTO.getAssigneeId() != null
                && !Objects.equals(existing.getAssigneeId(), requestDTO.getAssigneeId())) {
            String oldAssignee = existing.getAssigneeId() != null
                    ? existing.getAssigneeId().toString() : "UNASSIGNED";
            existing.setAssigneeId(requestDTO.getAssigneeId());
            recordHistory(existing, "ASSIGNEE_CHANGE", oldAssignee,
                    requestDTO.getAssigneeId().toString(), actor);
        }

        Task updated = taskRepository.save(existing);
        return taskMapper.toResponse(updated);
    }

    public TaskResponse updateStatus(Long taskId, TaskStatus newStatus, Long userId) {
        Task task = findTaskOrThrow(taskId);
        if (task.getStatus() != newStatus) {
            String previousStatus = task.getStatus().name();
            task.setStatus(newStatus);
            taskRepository.save(task);
            recordHistory(task, "STATUS_CHANGE", previousStatus, newStatus.name(), userId);
        }
        return taskMapper.toResponse(task);
    }

    public TaskResponse assignUser(Long taskId, Long assigneeId, Long userId) {
        Task task = findTaskOrThrow(taskId);
        if (!Objects.equals(task.getAssigneeId(), assigneeId)) {
            String previousAssignee = task.getAssigneeId() != null
                    ? task.getAssigneeId().toString() : "UNASSIGNED";
            task.setAssigneeId(assigneeId);
            taskRepository.save(task);
            recordHistory(task, "ASSIGNEE_CHANGE", previousAssignee,
                    assigneeId != null ? assigneeId.toString() : "UNASSIGNED", userId);
        }
        return taskMapper.toResponse(task);
    }

    public void deleteTask(Long taskId) {
        Task task = findTaskOrThrow(taskId);
        taskRepository.delete(task);
    }

    // ---- Comments ----

    public CommentResponse addComment(Long taskId, CommentRequest requestDTO) {
        Task task = findTaskOrThrow(taskId);
        Comment saved = commentRepository.save(taskMapper.toEntity(requestDTO, task));
        return taskMapper.toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<CommentResponse> getCommentsByTask(Long taskId) {
        findTaskOrThrow(taskId);
        return commentRepository.findByTaskIdOrderByCreatedAtAsc(taskId).stream()
                .map(taskMapper::toResponse)
                .collect(Collectors.toList());
    }

    public CommentResponse editComment(Long commentId, String newContent) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Commentaire introuvable avec l'ID : " + commentId));
        comment.setContent(newContent);
        return taskMapper.toResponse(commentRepository.save(comment));
    }

    public void deleteComment(Long commentId) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Commentaire introuvable avec l'ID : " + commentId));
        commentRepository.delete(comment);
    }

    // ---- Attachments ----

    public AttachmentResponse addAttachment(Long taskId, AttachmentRequest requestDTO) {
        Task task = findTaskOrThrow(taskId);
        FileAttachment saved = fileAttachmentRepository.save(taskMapper.toEntity(requestDTO, task));
        recordHistory(task, "ATTACHMENT_ADDED", null, saved.getFileName(), saved.getUploadedBy());
        return taskMapper.toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<AttachmentResponse> getAttachmentsByTask(Long taskId) {
        findTaskOrThrow(taskId);
        return fileAttachmentRepository.findByTaskId(taskId).stream()
                .map(taskMapper::toResponse)
                .collect(Collectors.toList());
    }

    public void deleteAttachment(Long attachmentId) {
        FileAttachment attachment = fileAttachmentRepository.findById(attachmentId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Piece jointe introuvable avec l'ID : " + attachmentId));
        fileAttachmentRepository.delete(attachment);
    }

    // ---- History ----

    @Transactional(readOnly = true)
    public List<TaskHistoryResponse> getTaskHistory(Long taskId) {
        findTaskOrThrow(taskId);
        return taskHistoryRepository.findByTaskIdOrderByTimestampDesc(taskId).stream()
                .map(taskMapper::toResponse)
                .collect(Collectors.toList());
    }

    // ---- helpers ----

    private Task findTaskOrThrow(Long taskId) {
        return taskRepository.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Tache introuvable avec l'ID : " + taskId));
    }

    private void recordHistory(Task task, String actionType, String previousValue,
                               String newValue, Long userId) {
        TaskHistory history = TaskHistory.builder()
                .task(task)
                .actionType(actionType)
                .previousValue(previousValue)
                .newValue(newValue)
                .userId(userId)
                .build();
        taskHistoryRepository.save(history);
    }
}

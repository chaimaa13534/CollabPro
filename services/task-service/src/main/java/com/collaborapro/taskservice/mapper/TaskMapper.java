package com.collaborapro.taskservice.mapper;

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
import com.collaborapro.taskservice.enums.Priority;
import com.collaborapro.taskservice.enums.TaskStatus;
import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.stereotype.Component;

/**
 * Maps between DTOs and entities. The {@code toResponse} methods walk the task's
 * lazy collections inside the calling {@code @Transactional} service method, so
 * {@code open-in-view} can stay off without triggering LazyInitializationException.
 */
@Component
public class TaskMapper {

    // ---- Task ----

    public Task toEntity(TaskRequest dto) {
        if (dto == null) {
            return null;
        }
        return Task.builder()
                .title(dto.getTitle())
                .description(dto.getDescription())
                .status(dto.getStatus() != null ? dto.getStatus() : TaskStatus.TODO)
                .priority(dto.getPriority() != null ? dto.getPriority() : Priority.MEDIUM)
                .dueDate(dto.getDueDate())
                .projectId(dto.getProjectId())
                .assigneeId(dto.getAssigneeId())
                .creatorId(dto.getCreatorId())
                .build();
    }

    public TaskResponse toResponse(Task task) {
        if (task == null) {
            return null;
        }
        return TaskResponse.builder()
                .id(task.getId())
                .title(task.getTitle())
                .description(task.getDescription())
                .status(task.getStatus())
                .priority(task.getPriority())
                .dueDate(task.getDueDate())
                .projectId(task.getProjectId())
                .assigneeId(task.getAssigneeId())
                .creatorId(task.getCreatorId())
                .comments(mapComments(task.getComments()))
                .attachments(mapAttachments(task.getAttachments()))
                .history(mapHistory(task.getHistory()))
                .build();
    }

    // ---- Comment ----

    public Comment toEntity(CommentRequest dto, Task task) {
        if (dto == null) {
            return null;
        }
        return Comment.builder()
                .content(dto.getContent())
                .authorId(dto.getAuthorId())
                .task(task)
                .build();
    }

    public CommentResponse toResponse(Comment comment) {
        if (comment == null) {
            return null;
        }
        return CommentResponse.builder()
                .id(comment.getId())
                .content(comment.getContent())
                .authorId(comment.getAuthorId())
                .createdAt(comment.getCreatedAt())
                .build();
    }

    // ---- File attachment ----

    public FileAttachment toEntity(AttachmentRequest dto, Task task) {
        if (dto == null) {
            return null;
        }
        return FileAttachment.builder()
                .fileName(dto.getFileName())
                .fileUrl(dto.getFileUrl())
                .uploadedBy(dto.getUploadedBy())
                .fileSize(dto.getFileSize())
                .task(task)
                .build();
    }

    public AttachmentResponse toResponse(FileAttachment attachment) {
        if (attachment == null) {
            return null;
        }
        return AttachmentResponse.builder()
                .id(attachment.getId())
                .fileName(attachment.getFileName())
                .fileUrl(attachment.getFileUrl())
                .uploadedBy(attachment.getUploadedBy())
                .fileSize(attachment.getFileSize())
                .uploadedAt(attachment.getUploadedAt())
                .build();
    }

    // ---- Task history ----

    public TaskHistoryResponse toResponse(TaskHistory history) {
        if (history == null) {
            return null;
        }
        return TaskHistoryResponse.builder()
                .id(history.getId())
                .actionType(history.getActionType())
                .previousValue(history.getPreviousValue())
                .newValue(history.getNewValue())
                .userId(history.getUserId())
                .timestamp(history.getTimestamp())
                .build();
    }

    // ---- list helpers ----

    private List<CommentResponse> mapComments(List<Comment> comments) {
        if (comments == null) {
            return Collections.emptyList();
        }
        return comments.stream().map(this::toResponse).collect(Collectors.toList());
    }

    private List<AttachmentResponse> mapAttachments(List<FileAttachment> attachments) {
        if (attachments == null) {
            return Collections.emptyList();
        }
        return attachments.stream().map(this::toResponse).collect(Collectors.toList());
    }

    private List<TaskHistoryResponse> mapHistory(List<TaskHistory> historyList) {
        if (historyList == null) {
            return Collections.emptyList();
        }
        return historyList.stream().map(this::toResponse).collect(Collectors.toList());
    }
}

package com.collaborapro.taskservice.dto;

import com.collaborapro.taskservice.enums.Priority;
import com.collaborapro.taskservice.enums.TaskStatus;
import java.time.LocalDate;
import java.util.List;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TaskResponse {

    private Long id;
    private String title;
    private String description;
    private TaskStatus status;
    private Priority priority;
    private LocalDate dueDate;
    private Long projectId;
    private Long assigneeId;
    private Long creatorId;
    private List<CommentResponse> comments;
    private List<AttachmentResponse> attachments;
    private List<TaskHistoryResponse> history;
}

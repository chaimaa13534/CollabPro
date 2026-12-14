package com.collaborapro.taskservice.dto;

import com.collaborapro.taskservice.enums.Priority;
import com.collaborapro.taskservice.enums.TaskStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TaskRequest {

    @NotBlank
    private String title;

    private String description;

    private TaskStatus status;

    private Priority priority;

    private LocalDate dueDate;

    @NotNull
    private Long projectId;

    private Long assigneeId;

    @NotNull
    private Long creatorId;
}

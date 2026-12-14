package com.collaborapro.taskservice.dto;

import java.time.LocalDateTime;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TaskHistoryResponse {

    private Long id;
    private String actionType;
    private String previousValue;
    private String newValue;
    private Long userId;
    private LocalDateTime timestamp;
}

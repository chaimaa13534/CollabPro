package com.collaborapro.projectservice.dto;

import java.time.LocalDateTime;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProjectMemberResponse {

    private Long id;
    private Long userId;
    private String projectRole;
    private LocalDateTime joinedAt;
}

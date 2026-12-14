package com.collaborapro.projectservice.dto;

import com.collaborapro.projectservice.enums.ProjectStatus;
import java.time.LocalDate;
import java.util.List;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProjectResponse {

    private Long id;
    private String name;
    private String description;
    private LocalDate startDate;
    private LocalDate endDate;
    private ProjectStatus status;
    private Long workspaceId;
    private List<ProjectMemberResponse> members;
}

package com.collaborapro.projectservice.dto;

import com.collaborapro.projectservice.enums.ProjectStatus;
import jakarta.validation.constraints.NotBlank;
import java.time.LocalDate;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProjectRequest {

    @NotBlank
    private String name;

    private String description;

    private LocalDate startDate;

    private LocalDate endDate;

    private ProjectStatus status;
}

package com.collaborapro.projectservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WorkspaceRequest {

    @NotBlank
    private String name;

    private String description;

    @NotNull
    private Long ownerId;
}

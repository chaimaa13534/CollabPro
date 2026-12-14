package com.collaborapro.taskservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AttachmentRequest {

    @NotBlank
    private String fileName;

    @NotBlank
    private String fileUrl;

    @NotNull
    private Long uploadedBy;

    private Long fileSize;
}

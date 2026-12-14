package com.collaborapro.taskservice.dto;

import java.time.LocalDateTime;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AttachmentResponse {

    private Long id;
    private String fileName;
    private String fileUrl;
    private Long uploadedBy;
    private Long fileSize;
    private LocalDateTime uploadedAt;
}

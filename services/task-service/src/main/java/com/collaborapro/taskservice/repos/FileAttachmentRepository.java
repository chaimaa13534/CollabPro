package com.collaborapro.taskservice.repos;

import com.collaborapro.taskservice.entities.FileAttachment;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface FileAttachmentRepository extends JpaRepository<FileAttachment, Long> {

    List<FileAttachment> findByTaskId(Long taskId);
}

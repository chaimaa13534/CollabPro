package com.collaborapro.taskservice.repos;

import com.collaborapro.taskservice.entities.TaskHistory;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface TaskHistoryRepository extends JpaRepository<TaskHistory, Long> {

    List<TaskHistory> findByTaskIdOrderByTimestampDesc(Long taskId);
}

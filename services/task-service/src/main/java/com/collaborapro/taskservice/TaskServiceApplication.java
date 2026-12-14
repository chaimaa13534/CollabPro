package com.collaborapro.taskservice;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * task-service owns the task-tracking domain: tasks, comments, file attachments
 * and an audit history of changes. It registers with the discovery server, pulls
 * configuration from the config server, and validates Bearer access tokens
 * minted by auth-service through the shared JWT security stack.
 */
@SpringBootApplication
public class TaskServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(TaskServiceApplication.class, args);
    }
}

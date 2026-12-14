package com.collaborapro.projectservice;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * project-service owns the project domain: workspaces, projects and project
 * membership. It registers with the discovery server, pulls configuration from
 * the config server, and validates Bearer access tokens minted by auth-service
 * through the shared JWT security stack (see {@code security} package).
 */
@SpringBootApplication
public class ProjectServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(ProjectServiceApplication.class, args);
    }
}

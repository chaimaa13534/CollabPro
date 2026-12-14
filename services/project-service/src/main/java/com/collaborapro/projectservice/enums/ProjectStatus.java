package com.collaborapro.projectservice.enums;

/** Lifecycle of a project, persisted as a string by JPA. */
public enum ProjectStatus {
    PENDING,
    IN_PROGRESS,
    COMPLETED,
    CANCELLED
}

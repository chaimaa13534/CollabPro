package com.collaborapro.projectservice.exceptions;

/** Thrown when a looked-up workspace, project or member does not exist. */
public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }
}

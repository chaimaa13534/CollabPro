package com.collaborapro.authservice.exceptions;

public class UserNotFoundException extends RuntimeException {

    public UserNotFoundException(String email) {
        super("User " + email + " not found");
    }

    public UserNotFoundException(Long id) {
        super("User " + id + " not found");
    }
}

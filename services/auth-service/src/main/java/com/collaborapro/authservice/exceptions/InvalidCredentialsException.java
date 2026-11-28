package com.collaborapro.authservice.exceptions;

/** Raised when an email/password pair does not match any enabled user. */
public class InvalidCredentialsException extends RuntimeException {

    public InvalidCredentialsException() {
        super("Invalid email or password");
    }
}

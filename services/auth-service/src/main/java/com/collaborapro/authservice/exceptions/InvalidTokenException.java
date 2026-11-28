package com.collaborapro.authservice.exceptions;

/** Raised when a JWT is malformed, expired, signed by another key, or not a refresh token. */
public class InvalidTokenException extends RuntimeException {

    public InvalidTokenException(String message) {
        super(message);
    }

    public InvalidTokenException() {
        this("Invalid or expired token");
    }
}

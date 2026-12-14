package com.collaborapro.projectservice.exceptions;

/** Thrown by {@code JwtService} when a Bearer token fails signature/issuer/expiry checks. */
public class InvalidTokenException extends RuntimeException {

    public InvalidTokenException() {
        super("Invalid or expired token");
    }

    public InvalidTokenException(String message) {
        super(message);
    }
}

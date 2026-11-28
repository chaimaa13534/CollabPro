package com.collaborapro.authservice.dto;

/**
 * Tokens returned to a client after a successful signup, login or refresh.
 * {@code expiresIn} is the access-token lifetime in seconds, so the frontend can
 * refresh proactively before it expires.
 */
public record AuthResponse(
        String accessToken,
        String refreshToken,
        String tokenType,
        long expiresIn) {

    public static final String TOKEN_TYPE = "Bearer";

    public AuthResponse(String accessToken, String refreshToken, long expiresInSeconds) {
        this(accessToken, refreshToken, TOKEN_TYPE, expiresInSeconds);
    }
}

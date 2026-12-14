package com.collaborapro.taskservice.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * JWT configuration, bound from {@code collaborapro.security.jwt.*}. Same
 * secret/issuer as auth-service so its access tokens are valid here. task-service
 * only verifies tokens; the TTL fields are present for parity but unused.
 */
@ConfigurationProperties(prefix = "collaborapro.security.jwt")
public record JwtProperties(
        String secret,
        String issuer,
        long accessTokenTtlMinutes,
        long refreshTokenTtlDays) {
}

package com.collaborapro.projectservice.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * JWT configuration, bound from {@code collaborapro.security.jwt.*}.
 *
 * <p>The same secret/issuer as auth-service is used so that access tokens minted
 * there are valid here. project-service only <em>verifies</em> tokens, so the
 * TTL fields are present for parity but unused by this service.
 */
@ConfigurationProperties(prefix = "collaborapro.security.jwt")
public record JwtProperties(
        String secret,
        String issuer,
        long accessTokenTtlMinutes,
        long refreshTokenTtlDays) {
}

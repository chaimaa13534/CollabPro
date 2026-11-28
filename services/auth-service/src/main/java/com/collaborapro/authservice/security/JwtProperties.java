package com.collaborapro.authservice.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * JWT configuration, bound from {@code collaborapro.security.jwt.*}.
 *
 * <p>Relaxed binding maps the kebab-case properties used in the config files
 * ({@code access-token-ttl-minutes}, {@code refresh-token-ttl-days}) to these
 * record components.
 */
@ConfigurationProperties(prefix = "collaborapro.security.jwt")
public record JwtProperties(
        String secret,
        String issuer,
        long accessTokenTtlMinutes,
        long refreshTokenTtlDays) {

    public long accessTokenTtlSeconds() {
        return accessTokenTtlMinutes * 60L;
    }

    public long refreshTokenTtlSeconds() {
        return refreshTokenTtlDays * 86_400L;
    }
}

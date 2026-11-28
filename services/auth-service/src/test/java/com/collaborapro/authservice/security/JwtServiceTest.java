package com.collaborapro.authservice.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.collaborapro.authservice.entities.Permission;
import com.collaborapro.authservice.entities.Role;
import com.collaborapro.authservice.entities.User;
import com.collaborapro.authservice.exceptions.InvalidTokenException;
import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.Test;

class JwtServiceTest {

    private static final String SECRET = "test-secret-test-secret-test-secret-test-secret-0123";
    private static final String ISSUER = "collaborapro-test";

    private final JwtService jwtService = new JwtService(
            new JwtProperties(SECRET, ISSUER, 30, 7));

    private User userWithAdminRole() {
        Role admin = new Role("ROLE_ADMIN");
        admin.addPermission(new Permission("project:read"));
        admin.addPermission(new Permission("user:manage"));
        User user = new User("admin@collaborapro.test", "irrelevant-hash", "CollabPro", "Admin");
        user.addRole(admin);
        return user;
    }

    @Test
    void accessTokenCarriesSubjectRolesPermissionsAndType() {
        String token = jwtService.generateAccessToken(userWithAdminRole());

        Claims claims = jwtService.parse(token);

        assertThat(claims.getSubject()).isEqualTo("admin@collaborapro.test");
        assertThat(claims.getIssuer()).isEqualTo(ISSUER);
        assertThat(claims.get(JwtService.CLAIM_TYPE, String.class)).isEqualTo(JwtService.TYPE_ACCESS);
        assertThat(claims.get(JwtService.CLAIM_ROLES, java.util.List.class)).contains("ROLE_ADMIN");
        assertThat(claims.get(JwtService.CLAIM_PERMISSIONS, java.util.List.class))
                .contains("project:read", "user:manage");
    }

    @Test
    void refreshTokenIsRecognizedAsRefresh() {
        String refresh = jwtService.generateRefreshToken(userWithAdminRole());

        assertThat(jwtService.isRefreshToken(refresh)).isTrue();
        assertThat(jwtService.extractEmail(refresh)).isEqualTo("admin@collaborapro.test");
    }

    @Test
    void accessTokenIsNotARefreshToken() {
        String access = jwtService.generateAccessToken(userWithAdminRole());

        assertThat(jwtService.isRefreshToken(access)).isFalse();
    }

    @Test
    void parseRejectsGarbage() {
        assertThatThrownBy(() -> jwtService.parse("not-a-jwt"))
                .isInstanceOf(InvalidTokenException.class);
    }

    @Test
    void parseRejectsTokenSignedByAnotherSecret() {
        JwtService other = new JwtService(
                new JwtProperties("another-secret-another-secret-another-secret-!!", ISSUER, 30, 7));
        String foreignToken = other.generateAccessToken(userWithAdminRole());

        assertThatThrownBy(() -> jwtService.parse(foreignToken))
                .isInstanceOf(InvalidTokenException.class);
    }

    @Test
    void parseRejectsExpiredToken() {
        // Negative TTL => expiration is in the past.
        JwtService expired = new JwtService(new JwtProperties(SECRET, ISSUER, -1, -1));
        String token = expired.generateAccessToken(userWithAdminRole());

        assertThatThrownBy(() -> expired.parse(token))
                .isInstanceOf(InvalidTokenException.class);
    }

    @Test
    void rejectsSecretShorterThan32Bytes() {
        assertThatThrownBy(() -> new JwtService(new JwtProperties("short", ISSUER, 30, 7)))
                .isInstanceOf(io.jsonwebtoken.security.WeakKeyException.class);
    }
}

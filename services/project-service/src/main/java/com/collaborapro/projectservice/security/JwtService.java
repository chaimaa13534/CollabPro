package com.collaborapro.projectservice.security;

import com.collaborapro.projectservice.exceptions.InvalidTokenException;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import io.jsonwebtoken.security.WeakKeyException;
import java.nio.charset.StandardCharsets;
import javax.crypto.SecretKey;
import org.springframework.stereotype.Service;

/**
 * Verifies Bearer access tokens (HS256). Unlike auth-service's JwtService, this
 * one does not <em>issue</em> tokens — project-service only consumes access
 * tokens produced by auth-service, so the {@code generate*} methods are omitted.
 *
 * <p>Constants are kept identical to auth-service so the {@link JwtAuthenticationFilter}
 * can read the {@code type}, {@code roles} and {@code permissions} claims.
 */
@Service
public class JwtService {

    public static final String CLAIM_TYPE = "type";
    public static final String CLAIM_ROLES = "roles";
    public static final String CLAIM_PERMISSIONS = "permissions";
    public static final String TYPE_ACCESS = "access";
    public static final String TYPE_REFRESH = "refresh";

    private final SecretKey key;
    private final io.jsonwebtoken.JwtParser parser;

    public JwtService(JwtProperties props) {
        byte[] secretBytes = props.secret().getBytes(StandardCharsets.UTF_8);
        if (secretBytes.length < 32) {
            throw new WeakKeyException(
                    "collaborapro.security.jwt.secret must be at least 32 bytes for HS256");
        }
        this.key = Keys.hmacShaKeyFor(secretBytes);
        this.parser = Jwts.parser()
                .verifyWith(key)
                .requireIssuer(props.issuer())
                .build();
    }

    public String extractEmail(String token) {
        return parse(token).getSubject();
    }

    /** Verifies signature, issuer and expiry; throws {@link InvalidTokenException} otherwise. */
    public Claims parse(String token) {
        try {
            return parser.parseSignedClaims(token).getPayload();
        } catch (JwtException | IllegalArgumentException e) {
            throw new InvalidTokenException();
        }
    }
}

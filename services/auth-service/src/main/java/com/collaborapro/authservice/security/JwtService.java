package com.collaborapro.authservice.security;

import com.collaborapro.authservice.entities.User;
import com.collaborapro.authservice.exceptions.InvalidTokenException;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import io.jsonwebtoken.security.WeakKeyException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import javax.crypto.SecretKey;
import org.springframework.stereotype.Service;

/**
 * Issues and verifies JSON Web Tokens (HS256).
 *
 * <p>Two token kinds are issued:
 * <ul>
 *   <li><b>access</b> — short-lived, carries the user's roles and permissions so
 *       downstream services (or the gateway) can authorize a request without a
 *       second call to auth-service;</li>
 *   <li><b>refresh</b> — long-lived, carries only the subject; exchanged for a
 *       new access token at {@code POST /api/auth/refresh}.</li>
 * </ul>
 */
@Service
public class JwtService {

    public static final String CLAIM_TYPE = "type";
    public static final String CLAIM_ROLES = "roles";
    public static final String CLAIM_PERMISSIONS = "permissions";
    public static final String TYPE_ACCESS = "access";
    public static final String TYPE_REFRESH = "refresh";

    private final JwtProperties props;
    private final SecretKey key;
    private final io.jsonwebtoken.JwtParser parser;

    public JwtService(JwtProperties props) {
        this.props = props;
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

    public String generateAccessToken(User user) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(user.getEmail())
                .issuer(props.issuer())
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusSeconds(props.accessTokenTtlSeconds())))
                .claim(CLAIM_TYPE, TYPE_ACCESS)
                .claim(CLAIM_ROLES, List.copyOf(user.roleNames()))
                .claim(CLAIM_PERMISSIONS, List.copyOf(user.permissionNames()))
                .signWith(key, Jwts.SIG.HS256)
                .compact();
    }

    public String generateRefreshToken(User user) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(user.getEmail())
                .issuer(props.issuer())
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusSeconds(props.refreshTokenTtlSeconds())))
                .claim(CLAIM_TYPE, TYPE_REFRESH)
                .signWith(key, Jwts.SIG.HS256)
                .compact();
    }

    /** Access-token lifetime in seconds, exposed for the {@code AuthResponse}. */
    public long accessTokenTtlSeconds() {
        return props.accessTokenTtlSeconds();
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

    public boolean isRefreshToken(String token) {
        return TYPE_REFRESH.equals(parse(token).get(CLAIM_TYPE, String.class));
    }
}

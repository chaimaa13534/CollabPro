package com.collaborapro.projectservice.security;

import com.collaborapro.projectservice.exceptions.InvalidTokenException;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Extracts the Bearer access token from the {@code Authorization} header,
 * verifies it, and populates the {@link SecurityContextHolder}. The token is
 * self-contained — roles and permissions are read from its claims, so no
 * database hit (and no call to auth-service) is needed per request.
 *
 * <p>Replicated from auth-service verbatim except for the package. If the header
 * is missing the filter is a no-op and the request proceeds unauthenticated (to
 * be rejected with 401 by the authorization rules). A refresh token is ignored
 * so the request is likewise rejected downstream.
 */
@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    public static final String BEARER_PREFIX = "Bearer ";

    private final JwtService jwtService;

    public JwtAuthenticationFilter(JwtService jwtService) {
        this.jwtService = jwtService;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header == null || !header.startsWith(BEARER_PREFIX)) {
            filterChain.doFilter(request, response);
            return;
        }
        String token = header.substring(BEARER_PREFIX.length());
        try {
            Claims claims = jwtService.parse(token);
            if (!JwtService.TYPE_ACCESS.equals(claims.get(JwtService.CLAIM_TYPE, String.class))) {
                // A refresh token must not be used to access resources.
                filterChain.doFilter(request, response);
                return;
            }
            String email = claims.getSubject();
            Collection<GrantedAuthority> authorities = authorities(claims);
            var auth = new UsernamePasswordAuthenticationToken(email, null, authorities);
            auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
            SecurityContextHolder.getContext().setAuthentication(auth);
        } catch (InvalidTokenException ignored) {
            // Leave the context unauthenticated; authorization will reject with 401.
        }
        filterChain.doFilter(request, response);
    }

    @SuppressWarnings("unchecked")
    private Collection<GrantedAuthority> authorities(Claims claims) {
        List<GrantedAuthority> authorities = new ArrayList<>();
        List<String> roles = claims.get(JwtService.CLAIM_ROLES, List.class);
        if (roles != null) {
            for (String role : roles) {
                authorities.add(new SimpleGrantedAuthority(role));
            }
        }
        List<String> permissions = claims.get(JwtService.CLAIM_PERMISSIONS, List.class);
        if (permissions != null) {
            for (String permission : permissions) {
                authorities.add(new SimpleGrantedAuthority(permission));
            }
        }
        return authorities;
    }
}

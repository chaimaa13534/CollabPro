package com.collaborapro.authservice;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * CollabPro identity service — the foundation every other service depends on.
 *
 * <p>Owns users, roles and permissions ({@code auth_db}) and issues JWT access
 * and refresh tokens. The API gateway validates the access token at the edge and
 * propagates the user identity to downstream services, so they normally do not
 * need to call auth-service again on the hot path.
 */
@SpringBootApplication
public class AuthServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(AuthServiceApplication.class, args);
    }
}

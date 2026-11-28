package com.collaborapro.authservice.controllers;

import com.collaborapro.authservice.dto.UserResponse;
import com.collaborapro.authservice.service.AuthService;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Directory endpoints over the {@code users} table owned by auth-service.
 *
 * <p>Every method here is restricted to {@code ROLE_ADMIN}: listing every account
 * is an administrator-only operation, enforced both at the URL level (the JWT
 * filter requires a valid access token) and at the method level
 * ({@link PreAuthorize}). A non-admin bearer receives a 403 from the
 * {@code AccessDeniedHandler}; a missing or invalid token receives a 401.
 */
@RestController
@RequestMapping("/api/users")
@PreAuthorize("hasRole('ADMIN')")
public class UserController {

    private final AuthService authService;

    public UserController(AuthService authService) {
        this.authService = authService;
    }

    /** Returns every user, sorted by id, with their roles and permissions. */
    @GetMapping
    @ResponseStatus(HttpStatus.OK)
    List<UserResponse> list() {
        return authService.listUsers();
    }
}

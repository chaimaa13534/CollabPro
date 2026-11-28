package com.collaborapro.authservice.controllers;

import com.collaborapro.authservice.dto.AuthResponse;
import com.collaborapro.authservice.dto.LoginRequest;
import com.collaborapro.authservice.dto.RefreshRequest;
import com.collaborapro.authservice.dto.SignupRequest;
import com.collaborapro.authservice.dto.UserResponse;
import com.collaborapro.authservice.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * Public and authenticated auth endpoints. The gateway routes {@code /api/auth/**}
 * here; security permits signup, login and refresh, while {@code /me} requires a
 * valid access token.
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/signup")
    ResponseEntity<AuthResponse> signup(@Valid @RequestBody SignupRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.signup(request));
    }

    @PostMapping("/login")
    AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @PostMapping("/refresh")
    AuthResponse refresh(@Valid @RequestBody RefreshRequest request) {
        return authService.refresh(request.refreshToken());
    }

    @GetMapping("/me")
    @ResponseStatus(HttpStatus.OK)
    UserResponse me(@AuthenticationPrincipal String email) {
        return authService.me(email);
    }
}

package com.collaborapro.authservice.service;

import com.collaborapro.authservice.dto.AuthResponse;
import com.collaborapro.authservice.dto.LoginRequest;
import com.collaborapro.authservice.dto.SignupRequest;
import com.collaborapro.authservice.dto.UserResponse;
import com.collaborapro.authservice.entities.Role;
import com.collaborapro.authservice.entities.User;
import com.collaborapro.authservice.exceptions.DuplicateEmailException;
import com.collaborapro.authservice.exceptions.InvalidCredentialsException;
import com.collaborapro.authservice.exceptions.InvalidTokenException;
import com.collaborapro.authservice.exceptions.UserNotFoundException;
import com.collaborapro.authservice.repos.RoleRepo;
import com.collaborapro.authservice.repos.UserRepo;
import com.collaborapro.authservice.security.JwtService;
import java.util.List;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Core authentication operations: account creation, credential verification and
 * token issuance/refresh.
 *
 * <p>Signup assigns the {@code ROLE_MEMBER} role, created on demand if it is not
 * yet in the database, so the flow does not depend on the dev-time
 * {@code AuthSeeder} having run.
 */
@Service
@Transactional
public class AuthService {

    public static final String ROLE_MEMBER = "ROLE_MEMBER";

    private final UserRepo userRepo;
    private final RoleRepo roleRepo;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepo userRepo, RoleRepo roleRepo,
                       PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepo = userRepo;
        this.roleRepo = roleRepo;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public AuthResponse signup(SignupRequest request) {
        String email = normalize(request.email());
        if (userRepo.existsByEmail(email)) {
            throw new DuplicateEmailException(email);
        }
        User user = new User(
                email,
                passwordEncoder.encode(request.password()),
                request.firstName().trim(),
                request.lastName().trim());
        user.addRole(defaultMemberRole());
        userRepo.save(user);
        return issueTokens(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String email = normalize(request.email());
        User user = userRepo.findByEmail(email)
                .orElseThrow(InvalidCredentialsException::new);
        if (!user.isEnabled()) {
            throw new InvalidCredentialsException();
        }
        if (!passwordEncoder.matches(request.password(), user.getPassword())) {
            // Same error as a missing user, to avoid user enumeration.
            throw new InvalidCredentialsException();
        }
        return issueTokens(user);
    }

    @Transactional(readOnly = true)
    public AuthResponse refresh(String refreshToken) {
        if (!jwtService.isRefreshToken(refreshToken)) {
            throw new InvalidTokenException("Not a refresh token");
        }
        String email = jwtService.extractEmail(refreshToken);
        User user = userRepo.findByEmail(email)
                .orElseThrow(() -> new InvalidTokenException("Unknown user in token"));
        if (!user.isEnabled()) {
            throw new InvalidTokenException("User is disabled");
        }
        return issueTokens(user);
    }

    @Transactional(readOnly = true)
    public UserResponse me(String email) {
        return UserResponse.from(userRepo.findByEmail(email)
                .orElseThrow(() -> new UserNotFoundException(email)));
    }

    /**
     * Returns every account, ordered by id, projected to {@link UserResponse}.
     * Reserved for {@code ROLE_ADMIN} (enforced on {@code UserController});
     * roles and permissions are fetched eagerly by the {@code User} entity, so
     * no N+1 issue occurs while materializing the DTOs.
     */
    @Transactional(readOnly = true)
    public List<UserResponse> listUsers() {
        return userRepo.findAllByOrderByIdAsc().stream()
                .map(UserResponse::from)
                .toList();
    }

    private AuthResponse issueTokens(User user) {
        String access = jwtService.generateAccessToken(user);
        String refresh = jwtService.generateRefreshToken(user);
        return new AuthResponse(access, refresh, jwtService.accessTokenTtlSeconds());
    }

    private Role defaultMemberRole() {
        return roleRepo.findByName(ROLE_MEMBER)
                .orElseGet(() -> roleRepo.save(new Role(ROLE_MEMBER)));
    }

    private String normalize(String email) {
        return email.trim().toLowerCase();
    }
}
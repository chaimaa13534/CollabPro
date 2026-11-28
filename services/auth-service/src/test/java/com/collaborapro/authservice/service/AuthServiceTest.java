package com.collaborapro.authservice.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.collaborapro.authservice.dto.AuthResponse;
import com.collaborapro.authservice.dto.LoginRequest;
import com.collaborapro.authservice.dto.SignupRequest;
import com.collaborapro.authservice.entities.Role;
import com.collaborapro.authservice.entities.User;
import com.collaborapro.authservice.exceptions.DuplicateEmailException;
import com.collaborapro.authservice.exceptions.InvalidCredentialsException;
import com.collaborapro.authservice.exceptions.InvalidTokenException;
import com.collaborapro.authservice.repos.RoleRepo;
import com.collaborapro.authservice.repos.UserRepo;
import com.collaborapro.authservice.security.JwtService;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    UserRepo userRepo;
    @Mock
    RoleRepo roleRepo;
    @Mock
    PasswordEncoder passwordEncoder;
    @Mock
    JwtService jwtService;

    @InjectMocks
    AuthService service;

    private final Role memberRole = new Role(AuthService.ROLE_MEMBER);

    @Test
    void signupNormalizesEmailEncodesPasswordAndIssuesTokens() {
        SignupRequest request = new SignupRequest(
                "John", "Doe", "  John@Example.com ", "password123");

        when(userRepo.existsByEmail("john@example.com")).thenReturn(false);
        when(roleRepo.findByName(AuthService.ROLE_MEMBER)).thenReturn(Optional.of(memberRole));
        when(passwordEncoder.encode("password123")).thenReturn("encoded-hash");
        when(jwtService.generateAccessToken(any(User.class))).thenReturn("access-xyz");
        when(jwtService.generateRefreshToken(any(User.class))).thenReturn("refresh-xyz");
        when(jwtService.accessTokenTtlSeconds()).thenReturn(1800L);

        AuthResponse response = service.signup(request);

        assertThat(response.accessToken()).isEqualTo("access-xyz");
        assertThat(response.refreshToken()).isEqualTo("refresh-xyz");
        assertThat(response.tokenType()).isEqualTo("Bearer");
        assertThat(response.expiresIn()).isEqualTo(1800L);

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepo).save(captor.capture());
        User saved = captor.getValue();
        assertThat(saved.getEmail()).isEqualTo("john@example.com");
        assertThat(saved.getPassword()).isEqualTo("encoded-hash");
        assertThat(saved.getFirstName()).isEqualTo("John");
        assertThat(saved.roleNames()).contains(AuthService.ROLE_MEMBER);
    }

    @Test
    void signupRejectsDuplicateEmail() {
        SignupRequest request = new SignupRequest("John", "Doe", "john@example.com", "password123");
        when(userRepo.existsByEmail("john@example.com")).thenReturn(true);

        assertThatThrownBy(() -> service.signup(request)).isInstanceOf(DuplicateEmailException.class);
        verify(userRepo, never()).save(any());
    }

    @Test
    void loginRejectsUnknownUser() {
        when(userRepo.findByEmail("missing@example.com")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.login(new LoginRequest("missing@example.com", "any")))
                .isInstanceOf(InvalidCredentialsException.class);
    }

    @Test
    void loginRejectsWrongPassword() {
        User user = new User("john@example.com", "stored-hash", "John", "Doe");
        when(userRepo.findByEmail("john@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong", "stored-hash")).thenReturn(false);

        assertThatThrownBy(() -> service.login(new LoginRequest("john@example.com", "wrong")))
                .isInstanceOf(InvalidCredentialsException.class);
    }

    @Test
    void refreshRejectsAccessToken() {
        when(jwtService.isRefreshToken("access-token")).thenReturn(false);

        assertThatThrownBy(() -> service.refresh("access-token"))
                .isInstanceOf(InvalidTokenException.class);
    }
}

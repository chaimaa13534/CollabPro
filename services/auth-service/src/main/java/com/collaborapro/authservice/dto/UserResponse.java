package com.collaborapro.authservice.dto;

import com.collaborapro.authservice.entities.User;
import java.time.Instant;
import java.util.Set;

public record UserResponse(
        Long id,
        String email,
        String firstName,
        String lastName,
        boolean enabled,
        Set<String> roles,
        Set<String> permissions,
        Instant createdAt) {

    public static UserResponse from(User u) {
        return new UserResponse(
                u.getId(),
                u.getEmail(),
                u.getFirstName(),
                u.getLastName(),
                u.isEnabled(),
                u.roleNames(),
                u.permissionNames(),
                u.getCreatedAt());
    }
}

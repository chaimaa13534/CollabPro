package com.collaborapro.authservice.security;

import com.collaborapro.authservice.entities.User;
import com.collaborapro.authservice.repos.UserRepo;
import java.util.ArrayList;
import java.util.List;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

/**
 * Loads a {@link User} by email and maps it to a Spring Security
 * {@link UserDetails}. The authorities are the user's role names (already
 * {@code ROLE_}-prefixed) plus every effective permission, so method/endpoint
 * security can use either {@code hasRole(...)} or {@code hasAuthority(...)}.
 */
@Service
public class AuthUserDetailsService implements UserDetailsService {

    private final UserRepo userRepo;

    public AuthUserDetailsService(UserRepo userRepo) {
        this.userRepo = userRepo;
    }

    @Override
    public UserDetails loadUserByUsername(String email) {
        User user = userRepo.findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("User " + email + " not found"));
        return org.springframework.security.core.userdetails.User.builder()
                .username(user.getEmail())
                .password(user.getPassword())
                .disabled(!user.isEnabled())
                .authorities(authorities(user))
                .build();
    }

    private List<GrantedAuthority> authorities(User user) {
        List<GrantedAuthority> authorities = new ArrayList<>();
        for (String role : user.roleNames()) {
            authorities.add(new SimpleGrantedAuthority(role));
        }
        for (String permission : user.permissionNames()) {
            authorities.add(new SimpleGrantedAuthority(permission));
        }
        return authorities;
    }
}

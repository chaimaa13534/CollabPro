package com.collaborapro.authservice.config;

import com.collaborapro.authservice.entities.Permission;
import com.collaborapro.authservice.entities.Role;
import com.collaborapro.authservice.entities.User;
import com.collaborapro.authservice.repos.PermissionRepo;
import com.collaborapro.authservice.repos.RoleRepo;
import com.collaborapro.authservice.repos.UserRepo;
import com.collaborapro.authservice.service.AuthService;
import java.util.Set;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Seeds a small RBAC catalog and a default admin account on startup, for local
 * development and demos. Disabled by setting
 * {@code collaborapro.security.seeder.enabled=false}. The operation is idempotent:
 * existing rows are reused, so it is safe to run on every boot.
 */
@Component
public class AuthSeeder implements CommandLineRunner {

    private final PermissionRepo permissionRepo;
    private final RoleRepo roleRepo;
    private final UserRepo userRepo;
    private final PasswordEncoder passwordEncoder;

    @Value("${collaborapro.security.seeder.enabled:true}")
    private boolean enabled;

    @Value("${collaborapro.security.seeder.admin-email:admin@collaborapro.test}")
    private String adminEmail;

    @Value("${collaborapro.security.seeder.admin-password:admin12345}")
    private String adminPassword;

    public AuthSeeder(PermissionRepo permissionRepo, RoleRepo roleRepo,
                      UserRepo userRepo, PasswordEncoder passwordEncoder) {
        this.permissionRepo = permissionRepo;
        this.roleRepo = roleRepo;
        this.userRepo = userRepo;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!enabled) {
            return;
        }
        Permission projectRead = permission("project:read");
        Permission projectWrite = permission("project:write");
        Permission taskRead = permission("task:read");
        Permission taskWrite = permission("task:write");
        Permission userRead = permission("user:read");
        Permission userManage = permission("user:manage");

        role(AuthService.ROLE_MEMBER, Set.of(projectRead, taskRead, taskWrite));
        role("ROLE_ADMIN", Set.of(projectRead, projectWrite, taskRead, taskWrite,
                userRead, userManage));

        if (userRepo.findByEmail(adminEmail).isEmpty()) {
            User admin = new User(
                    adminEmail,
                    passwordEncoder.encode(adminPassword),
                    "CollabPro",
                    "Admin");
            admin.addRole(roleRepo.findByName("ROLE_ADMIN").orElseThrow());
            userRepo.save(admin);
        }
    }

    private Permission permission(String name) {
        return permissionRepo.findByName(name).orElseGet(() -> permissionRepo.save(new Permission(name)));
    }

    private Role role(String name, Set<Permission> permissions) {
        return roleRepo.findByName(name).orElseGet(() -> {
            Role role = new Role(name);
            permissions.forEach(role::addPermission);
            return roleRepo.save(role);
        });
    }
}

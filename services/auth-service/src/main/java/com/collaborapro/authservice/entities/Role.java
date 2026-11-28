package com.collaborapro.authservice.entities;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.Table;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.Objects;
import java.util.Set;

/**
 * A named role assigned to users (e.g. {@code ROLE_ADMIN}, {@code ROLE_MEMBER}).
 * A role aggregates a set of {@link Permission}s; the effective permissions of a
 * user are the union of its roles' permissions.
 *
 * <p>Permissions are fetched eagerly because they are always needed together
 * with the role when building a JWT or an {@code Authentication}. Collections use
 * {@link Set} (not bags) to avoid Hibernate's multiple-bag fetch restriction.
 */
@Entity
@Table(name = "roles")
public class Role {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String name;

    @ManyToMany(fetch = FetchType.EAGER)
    @JoinTable(
            name = "role_permissions",
            joinColumns = @JoinColumn(name = "role_id"),
            inverseJoinColumns = @JoinColumn(name = "permission_id"))
    private Set<Permission> permissions = new LinkedHashSet<>();

    protected Role() {
        // required by JPA
    }

    public Role(String name) {
        this.name = name;
    }

    public Role addPermission(Permission permission) {
        this.permissions.add(permission);
        return this;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public Set<Permission> getPermissions() {
        return permissions;
    }

    /** The permission names, as plain strings (handy for JWT claims and authorities). */
    public Set<String> permissionNames() {
        Set<String> names = new HashSet<>();
        for (Permission p : permissions) {
            names.add(p.getName());
        }
        return names;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof Role that)) return false;
        return Objects.equals(name, that.name);
    }

    @Override
    public int hashCode() {
        return Objects.hash(name);
    }
}

package com.collaborapro.authservice.repos;

import com.collaborapro.authservice.entities.Permission;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PermissionRepo extends JpaRepository<Permission, Long> {

    Optional<Permission> findByName(String name);
}

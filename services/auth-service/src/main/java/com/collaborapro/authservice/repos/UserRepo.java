package com.collaborapro.authservice.repos;

import com.collaborapro.authservice.entities.User;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface UserRepo extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    /** Every user ordered by id, for the admin directory endpoint. */
    List<User> findAllByOrderByIdAsc();
}

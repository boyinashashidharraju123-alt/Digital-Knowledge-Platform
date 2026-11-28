package com.klu.auth.controller;

import com.klu.auth.entity.User;
import com.klu.auth.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * Admin user management endpoints served by auth-service behind api-gateway.
 */
@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserRepository userRepository;

    public UserController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public record UserSummary(Long id, String username, String email, String role, String createdAt) {
        static UserSummary from(User u) {
            return new UserSummary(
                    u.getId(),
                    u.getUsername(),
                    u.getEmail(),
                    u.getRole(),
                    u.getCreatedAt() != null ? u.getCreatedAt().toString() : null
            );
        }
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public List<UserSummary> listUsers() {
        return userRepository.findAll().stream()
                .map(UserSummary::from)
                .toList();
    }

    @PutMapping("/{id}/role")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> updateRole(@PathVariable Long id,
                                        @RequestBody Map<String, String> body,
                                        Authentication auth) {
        String requestedRole = body != null ? body.get("role") : null;
        if (requestedRole == null ||
                (!"ADMIN".equalsIgnoreCase(requestedRole) && !"STUDENT".equalsIgnoreCase(requestedRole))) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Role must be ADMIN or STUDENT"));
        }

        return userRepository.findById(id).map(user -> {
            String normalizedRole = requestedRole.toUpperCase();
            if (user.getUsername().equalsIgnoreCase(auth.getName()) && !"ADMIN".equals(normalizedRole)) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "You cannot demote your own active admin account"));
            }
            user.setRole(normalizedRole);
            User saved = userRepository.save(user);
            return ResponseEntity.ok(UserSummary.from(saved));
        }).orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "User not found")));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<?> deleteUser(@PathVariable Long id, Authentication auth) {
        return userRepository.findById(id).map(user -> {
            if (user.getUsername().equalsIgnoreCase(auth.getName())) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "You cannot delete your own active admin account"));
            }
            userRepository.delete(user);
            return ResponseEntity.ok(Map.of("message", "User deleted", "id", id));
        }).orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(Map.of("error", "User not found")));
    }
}

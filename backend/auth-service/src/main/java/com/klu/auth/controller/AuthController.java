package com.klu.auth.controller;

import com.klu.auth.entity.User;
import com.klu.auth.model.LoginRequest;
import com.klu.auth.model.RegisterRequest;
import com.klu.auth.repository.UserRepository;
import com.klu.auth.service.JwtService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final JwtService jwtService;
    private final PasswordEncoder encoder;
    private final UserRepository userRepository;

    public AuthController(JwtService jwtService, PasswordEncoder encoder, UserRepository userRepository) {
        this.jwtService = jwtService;
        this.encoder = encoder;
        this.userRepository = userRepository;
    }

    /** Register a new user. Returns 201 with user info on success. */
    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest req) {
        String cleanUsername = req.username().trim();
        String cleanEmail = req.email().trim().toLowerCase();

        if (userRepository.existsByUsernameIgnoreCase(cleanUsername)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "Username already exists"));
        }
        if (userRepository.existsByEmailIgnoreCase(cleanEmail)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "Email already registered"));
        }
        String role = (req.role() != null && req.role().equalsIgnoreCase("ADMIN")) ? "ADMIN" : "STUDENT";
        User user = new User(cleanUsername, cleanEmail, encoder.encode(req.password()), role);
        User saved = userRepository.save(user);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of(
                        "message", "User registered successfully",
                        "id", saved.getId(),
                        "username", saved.getUsername(),
                        "email", saved.getEmail(),
                        "role", saved.getRole()
                ));
    }

    /** Login with username + password. Returns JWT token on success. */
    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest req) {
        String cleanUsername = req.username().trim();
        Optional<User> optUser = userRepository.findByUsernameIgnoreCase(cleanUsername);
        if (optUser.isEmpty() || !encoder.matches(req.password(), optUser.get().getPassword())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Invalid username or password"));
        }
        User user = optUser.get();
        String token = jwtService.generateToken(user.getUsername(), user.getRole());
        return ResponseEntity.ok(Map.of(
                "id", user.getId(),
                "username", user.getUsername(),
                "email", user.getEmail(),
                "role", user.getRole(),
                "token", token
        ));
    }

    /** Validate a JWT token. Used internally by other services and frontend session checks. */
    @GetMapping("/validate")
    public ResponseEntity<?> validate(@RequestParam String token) {
        if (!jwtService.validateToken(token)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("valid", false, "error", "Token is invalid or expired"));
        }
        return ResponseEntity.ok(Map.of(
                "valid", true,
                "username", jwtService.extractUsername(token),
                "role", jwtService.extractRole(token)
        ));
    }

    /** Get currently authenticated user's profile. */
    @GetMapping("/me")
    public ResponseEntity<?> me(Authentication auth) {
        if (auth == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Not authenticated"));
        }
        return userRepository.findByUsernameIgnoreCase(auth.getName())
                .map(user -> ResponseEntity.ok(Map.of(
                        "id", user.getId(),
                        "username", user.getUsername(),
                        "email", user.getEmail(),
                        "role", user.getRole(),
                        "createdAt", user.getCreatedAt() != null ? user.getCreatedAt().toString() : ""
                )))
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("error", "User not found")));
    }

    /** Health/info endpoint to confirm the service is running. */
    @GetMapping("/info")
    public Map<String, String> info() {
        return Map.of(
                "service", "auth-service",
                "version", "1.0.0",
                "description", "PS029 Digital Knowledge Platform Auth Service"
        );
    }
}

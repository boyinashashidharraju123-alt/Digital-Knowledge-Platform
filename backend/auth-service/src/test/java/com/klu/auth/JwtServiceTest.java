package com.klu.auth;

import com.klu.auth.service.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    private JwtService jwtService;

    @BeforeEach
    void setUp() {
        jwtService = new JwtService();
        ReflectionTestUtils.setField(jwtService, "secret",
                "KLU-DigitalKnowledge-Platform-Secret-Key-2026-For-Demo-Only");
    }

    @Test
    void generateToken_shouldNotBeNull() {
        String token = jwtService.generateToken("testuser", "STUDENT");
        assertNotNull(token);
        assertFalse(token.isEmpty());
    }

    @Test
    void extractUsername_shouldMatchOriginalUsername() {
        String token = jwtService.generateToken("alice", "ADMIN");
        assertEquals("alice", jwtService.extractUsername(token));
    }

    @Test
    void extractRole_shouldMatchOriginalRole() {
        String token = jwtService.generateToken("bob", "STUDENT");
        assertEquals("STUDENT", jwtService.extractRole(token));
    }

    @Test
    void validateToken_shouldReturnTrueForValidToken() {
        String token = jwtService.generateToken("charlie", "STUDENT");
        assertTrue(jwtService.validateToken(token));
    }

    @Test
    void validateToken_shouldReturnFalseForInvalidToken() {
        assertFalse(jwtService.validateToken("garbage.token.value"));
    }

    @Test
    void validateToken_shouldReturnFalseForEmptyToken() {
        assertFalse(jwtService.validateToken(""));
    }

    @Test
    void tokenContainsThreeParts() {
        String token = jwtService.generateToken("user", "STUDENT");
        String[] parts = token.split("\\.");
        assertEquals(3, parts.length, "JWT must have header.payload.signature");
    }
}

package com.klu.auth.service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@Service
public class JwtService {

    @Value("${jwt.secret}")
    private String secret;

    private SecretKey getKey() {
        return Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    /** Generate a signed JWT for the given username and role. */
    public String generateToken(String username, String role) {
        long now = System.currentTimeMillis();
        return Jwts.builder()
                .subject(username)
                .claim("role", role)
                .issuedAt(new Date(now))
                .expiration(new Date(now + 60 * 60 * 1000)) // 1 hour
                .signWith(getKey(), io.jsonwebtoken.Jwts.SIG.HS256)
                .compact();
    }

    /** Parse all claims from a token; throws if invalid/expired. */
    public Claims extractAllClaims(String token) {
        return Jwts.parser()
                .verifyWith(getKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    /** Extract the subject (username) from a token. */
    public String extractUsername(String token) {
        return extractAllClaims(token).getSubject();
    }

    /** Extract the role claim from a token. */
    public String extractRole(String token) {
        return extractAllClaims(token).get("role", String.class);
    }

    /** Return true if token is valid (signature OK and not expired). */
    public boolean validateToken(String token) {
        try {
            extractAllClaims(token);
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}

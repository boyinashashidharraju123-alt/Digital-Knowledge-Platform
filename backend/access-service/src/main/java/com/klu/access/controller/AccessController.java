package com.klu.access.controller;

import com.klu.access.client.ContentClient;
import com.klu.access.client.UsageClient;
import com.klu.access.dto.ContentDto;
import com.klu.access.dto.SubscribeRequest;
import com.klu.access.dto.UsageRecordRequest;
import com.klu.access.entity.UserSubscription;
import com.klu.access.repository.UserSubscriptionRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Access control controller.
 *
 * Flow for GET /api/access/check/{contentId}:
 * 1. Get authenticated username and role from JWT
 * 2. Fetch content metadata from knowledge-service (via Feign)
 * 3. Check if user has permission based on role, accessLevel, and active
 * non-expired subscription
 * 4. If allowed, record the access event via usage-service (via Feign)
 * 5. Return the content metadata (or 403 if denied)
 */
@RestController
@RequestMapping("/api/access")
public class AccessController {

    private final UserSubscriptionRepository subscriptionRepo;
    private final ContentClient contentClient;
    private final UsageClient usageClient;

    public AccessController(UserSubscriptionRepository subscriptionRepo,
            ContentClient contentClient,
            UsageClient usageClient) {
        this.subscriptionRepo = subscriptionRepo;
        this.contentClient = contentClient;
        this.usageClient = usageClient;
    }

    /**
     * Check if the authenticated user is allowed to access a specific content item.
     * If allowed, records the access event in usage-service.
     * Returns the content metadata or 403 if denied.
     */
    @GetMapping("/check/{contentId}")
    public ResponseEntity<?> checkAccess(@PathVariable Long contentId, Authentication auth) {
        String username = auth.getName();
        String role = extractRole(auth);

        // Fetch content metadata from knowledge-service
        ContentDto content;
        try {
            content = contentClient.getContentById(contentId);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", "Content not found", "contentId", contentId));
        }

        if (content == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", "Content not found", "contentId", contentId));
        }

        boolean hasAccess = checkUserAccess(username, role, content);

        if (!hasAccess) {
            String hint = "ADMIN".equalsIgnoreCase(content.getAccessLevel()) && !"ADMIN".equals(role)
                    ? "This resource is restricted to Administrators"
                    : "Subscribe to this content or its category to unlock access";
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of(
                            "error", "Access denied",
                            "username", username,
                            "contentId", contentId,
                            "requiredLevel", content.getAccessLevel() != null ? content.getAccessLevel() : "STUDENT",
                            "subscriptionRequired", content.isSubscriptionRequired(),
                            "hint", hint));
        }

        // Record access event in usage-service
        try {
            usageClient.recordUsage(new UsageRecordRequest(username, contentId, "ACCESS"));
        } catch (Exception e) {
            System.err.println("[Access-Service] Warning: Could not record usage: " + e.getMessage());
        }

        return ResponseEntity.ok(Map.of(
                "access", "GRANTED",
                "username", username,
                "content", content));
    }

    /**
     * Subscribe the authenticated user to a content resource or category.
     */
    @PostMapping("/subscribe")
    public ResponseEntity<?> subscribe(@Valid @RequestBody SubscribeRequest req, Authentication auth) {
        String username = auth.getName();
        String resourceType = req.getResourceType().trim().toUpperCase();
        if (!"CONTENT_ID".equals(resourceType) && !"CATEGORY".equals(resourceType)) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "resourceType must be CONTENT_ID or CATEGORY"));
        }
        String resourceIdentifier = "CATEGORY".equals(resourceType)
                ? req.getResourceIdentifier().trim().toUpperCase()
                : req.getResourceIdentifier().trim();
        if ("CONTENT_ID".equals(resourceType) && !resourceIdentifier.matches("\\d+")) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "resourceIdentifier must be a numeric content ID for CONTENT_ID subscriptions"));
        }

        LocalDate expiry;
        try {
            expiry = (req.getExpiryDate() != null && !req.getExpiryDate().isBlank())
                    ? LocalDate.parse(req.getExpiryDate().trim())
                    : LocalDate.now().plusYears(1);
        } catch (DateTimeParseException ex) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Invalid expiryDate format. Expected YYYY-MM-DD"));
        }

        if (expiry.isBefore(LocalDate.now())) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Expiry date cannot be in the past"));
        }

        // Check active non-expired duplicate subscription
        List<UserSubscription> existing = subscriptionRepo.findByUsernameAndActive(username, true);
        boolean alreadyActive = existing.stream()
                .anyMatch(sub -> sub.getResourceIdentifier() != null
                        && sub.getResourceIdentifier().equalsIgnoreCase(resourceIdentifier)
                        && (sub.getExpiryDate() == null || !sub.getExpiryDate().isBefore(LocalDate.now())));

        if (alreadyActive) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "Already subscribed to this resource"));
        }

        // Deactivate any expired subscriptions for the same resource
        existing.stream()
                .filter(sub -> sub.getResourceIdentifier() != null
                        && sub.getResourceIdentifier().equalsIgnoreCase(resourceIdentifier)
                        && sub.getExpiryDate() != null && sub.getExpiryDate().isBefore(LocalDate.now()))
                .forEach(sub -> {
                    sub.setActive(false);
                    subscriptionRepo.save(sub);
                });

        String role = extractRole(auth);
        UserSubscription subscription = new UserSubscription(
                username, resourceIdentifier, resourceType, role, expiry);
        UserSubscription saved = subscriptionRepo.save(subscription);

        // Record subscription event
        try {
            Long contentId = "CONTENT_ID".equals(resourceType) ? Long.valueOf(resourceIdentifier) : null;
            usageClient.recordUsage(new UsageRecordRequest(username, contentId, "SUBSCRIBE"));
        } catch (Exception ignored) {
        }

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of(
                        "id", saved.getId(),
                        "message", "Subscription created successfully",
                        "username", username,
                        "resource", resourceIdentifier,
                        "resourceType", resourceType,
                        "expiryDate", expiry.toString()));
    }

    /**
     * List all active non-expired subscriptions for the authenticated user.
     */
    @GetMapping("/subscriptions")
    public ResponseEntity<List<UserSubscription>> getMySubscriptions(Authentication auth) {
        LocalDate today = LocalDate.now();
        List<UserSubscription> subs = subscriptionRepo.findByUsernameAndActive(auth.getName(), true).stream()
                .filter(sub -> sub.getExpiryDate() == null || !sub.getExpiryDate().isBefore(today))
                .toList();
        return ResponseEntity.ok(subs);
    }

    /**
     * Cancel (deactivate) a subscription.
     */
    @DeleteMapping("/subscriptions/{id}")
    public ResponseEntity<?> cancelSubscription(@PathVariable Long id, Authentication auth) {
        return subscriptionRepo.findById(id).map(sub -> {
            if (!sub.getUsername().equals(auth.getName()) && !"ADMIN".equals(extractRole(auth))) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("error", "You can only cancel your own subscriptions"));
            }
            sub.setActive(false);
            subscriptionRepo.save(sub);
            return ResponseEntity.ok(Map.of("message", "Subscription cancelled"));
        }).orElse(ResponseEntity.notFound().build());
    }

    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------

    private boolean checkUserAccess(String username, String role, ContentDto content) {
        // Admins always have access
        if ("ADMIN".equals(role))
            return true;

        // Enforce ADMIN-only accessLevel even when subscription flags differ
        if ("ADMIN".equalsIgnoreCase(content.getAccessLevel())) {
            return false;
        }

        // If content requires no subscription, STUDENT role is enough
        if (!content.isSubscriptionRequired()) {
            return "STUDENT".equals(role) || "ADMIN".equals(role);
        }

        // Subscription required: check active and non-expired subscription for
        // contentId or category
        LocalDate today = LocalDate.now();
        String contentIdStr = String.valueOf(content.getId());
        String category = content.getCategory() != null ? content.getCategory() : "";

        return subscriptionRepo.findByUsernameAndActive(username, true).stream()
                .filter(sub -> sub.getExpiryDate() == null || !sub.getExpiryDate().isBefore(today))
                .anyMatch(sub -> sub.getResourceIdentifier() != null
                        && (sub.getResourceIdentifier().equalsIgnoreCase(contentIdStr)
                                || sub.getResourceIdentifier().equalsIgnoreCase(category)));
    }

    private String extractRole(Authentication auth) {
        if (auth instanceof org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken jwtAuth) {
            String roleClaim = jwtAuth.getToken().getClaimAsString("role");
            if (roleClaim != null && !roleClaim.isBlank()) {
                return roleClaim.toUpperCase();
            }
        }
        return auth.getAuthorities().stream()
                .map(org.springframework.security.core.GrantedAuthority::getAuthority)
                .filter(Objects::nonNull)
                .filter(a -> a.startsWith("ROLE_"))
                .map(a -> a.substring(5))
                .findFirst()
                .orElse("STUDENT");
    }
}

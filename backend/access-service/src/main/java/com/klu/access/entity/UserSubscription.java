package com.klu.access.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Represents a user's subscription/access grant to content or a content category.
 */
@Entity
@Table(name = "user_subscriptions")
public class UserSubscription {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String username;

    /** Either a specific contentId (as a string) or a category like 'BOOK','JOURNAL','RESEARCH' */
    @Column(nullable = false)
    private String resourceIdentifier;

    /** Type: CONTENT_ID or CATEGORY */
    @Column(nullable = false)
    private String resourceType;

    @Column(nullable = false)
    private String subscriptionLevel; // STUDENT or ADMIN

    private boolean active = true;

    private LocalDate expiryDate;

    private LocalDateTime subscribedAt;

    public UserSubscription() {}

    public UserSubscription(String username, String resourceIdentifier, String resourceType,
                            String subscriptionLevel, LocalDate expiryDate) {
        this.username = username;
        this.resourceIdentifier = resourceIdentifier;
        this.resourceType = resourceType;
        this.subscriptionLevel = subscriptionLevel;
        this.expiryDate = expiryDate;
        this.active = true;
        this.subscribedAt = LocalDateTime.now();
    }

    @PrePersist
    public void prePersist() {
        if (subscribedAt == null) subscribedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getResourceIdentifier() { return resourceIdentifier; }
    public void setResourceIdentifier(String resourceIdentifier) { this.resourceIdentifier = resourceIdentifier; }
    public String getResourceType() { return resourceType; }
    public void setResourceType(String resourceType) { this.resourceType = resourceType; }
    public String getSubscriptionLevel() { return subscriptionLevel; }
    public void setSubscriptionLevel(String subscriptionLevel) { this.subscriptionLevel = subscriptionLevel; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public LocalDate getExpiryDate() { return expiryDate; }
    public void setExpiryDate(LocalDate expiryDate) { this.expiryDate = expiryDate; }
    public LocalDateTime getSubscribedAt() { return subscribedAt; }
    public void setSubscribedAt(LocalDateTime subscribedAt) { this.subscribedAt = subscribedAt; }
}

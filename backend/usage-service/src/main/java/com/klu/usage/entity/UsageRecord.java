package com.klu.usage.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * Records every content access, read, or subscription event by a user.
 */
@Entity
@Table(name = "usage_records")
public class UsageRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String username;

    private Long contentId; // nullable for SUBSCRIBE action

    @Column(nullable = false)
    private String action; // ACCESS, READ_START, READ_END, SUBSCRIBE, DOWNLOAD

    @Column(nullable = false)
    private LocalDateTime timestamp;

    private Integer durationSeconds; // for READ_END events

    public UsageRecord() {}

    public UsageRecord(String username, Long contentId, String action) {
        this.username = username;
        this.contentId = contentId;
        this.action = action;
        this.timestamp = LocalDateTime.now();
    }

    @PrePersist
    public void prePersist() {
        if (timestamp == null) timestamp = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public Long getContentId() { return contentId; }
    public void setContentId(Long contentId) { this.contentId = contentId; }
    public String getAction() { return action; }
    public void setAction(String action) { this.action = action; }
    public LocalDateTime getTimestamp() { return timestamp; }
    public void setTimestamp(LocalDateTime timestamp) { this.timestamp = timestamp; }
    public Integer getDurationSeconds() { return durationSeconds; }
    public void setDurationSeconds(Integer durationSeconds) { this.durationSeconds = durationSeconds; }
}

package com.klu.usage.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * Request body for recording a usage event.
 * Sent by access-service when a user accesses content.
 */
public class UsageRecordRequest {

    @NotBlank(message = "Username is required")
    private String username;

    private Long contentId; // nullable for SUBSCRIBE action

    @NotBlank(message = "Action is required")
    private String action; // ACCESS, READ_START, READ_END, SUBSCRIBE, DOWNLOAD

    private Integer durationSeconds; // optional, for READ_END

    public UsageRecordRequest() {}

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public Long getContentId() { return contentId; }
    public void setContentId(Long contentId) { this.contentId = contentId; }
    public String getAction() { return action; }
    public void setAction(String action) { this.action = action; }
    public Integer getDurationSeconds() { return durationSeconds; }
    public void setDurationSeconds(Integer durationSeconds) { this.durationSeconds = durationSeconds; }
}

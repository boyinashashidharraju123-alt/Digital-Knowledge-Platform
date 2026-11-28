package com.klu.access.dto;

/**
 * DTO sent to usage-service to record a content access event.
 */
public class UsageRecordRequest {
    private String username;
    private Long contentId;
    private String action;

    public UsageRecordRequest() {}

    public UsageRecordRequest(String username, Long contentId, String action) {
        this.username = username;
        this.contentId = contentId;
        this.action = action;
    }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public Long getContentId() { return contentId; }
    public void setContentId(Long contentId) { this.contentId = contentId; }
    public String getAction() { return action; }
    public void setAction(String action) { this.action = action; }
}

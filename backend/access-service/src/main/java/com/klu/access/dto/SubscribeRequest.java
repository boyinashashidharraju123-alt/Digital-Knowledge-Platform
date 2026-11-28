package com.klu.access.dto;

import jakarta.validation.constraints.NotBlank;

/**
 * Request body for subscribing a user to a resource.
 */
public class SubscribeRequest {

    @NotBlank(message = "resourceIdentifier is required")
    private String resourceIdentifier; // contentId or category

    @NotBlank(message = "resourceType is required (CONTENT_ID or CATEGORY)")
    private String resourceType;

    private String expiryDate; // ISO date string: 2026-12-31

    public SubscribeRequest() {}

    public String getResourceIdentifier() { return resourceIdentifier; }
    public void setResourceIdentifier(String resourceIdentifier) { this.resourceIdentifier = resourceIdentifier; }
    public String getResourceType() { return resourceType; }
    public void setResourceType(String resourceType) { this.resourceType = resourceType; }
    public String getExpiryDate() { return expiryDate; }
    public void setExpiryDate(String expiryDate) { this.expiryDate = expiryDate; }
}

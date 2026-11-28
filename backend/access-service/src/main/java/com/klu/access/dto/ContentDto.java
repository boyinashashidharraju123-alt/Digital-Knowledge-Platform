package com.klu.access.dto;

/**
 * DTO matching Content entity fields returned by knowledge-service.
 */
public class ContentDto {
    private Long id;
    private String title;
    private String author;
    private String category;
    private String description;
    private String publisher;
    private Integer publicationYear;
    private String accessLevel;
    private boolean subscriptionRequired;
    private String objectives;
    private String level;
    private String duration;
    private String contentBody;

    public ContentDto() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getAuthor() { return author; }
    public void setAuthor(String author) { this.author = author; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getPublisher() { return publisher; }
    public void setPublisher(String publisher) { this.publisher = publisher; }
    public Integer getPublicationYear() { return publicationYear; }
    public void setPublicationYear(Integer publicationYear) { this.publicationYear = publicationYear; }
    public String getAccessLevel() { return accessLevel; }
    public void setAccessLevel(String accessLevel) { this.accessLevel = accessLevel; }
    public boolean isSubscriptionRequired() { return subscriptionRequired; }
    public void setSubscriptionRequired(boolean subscriptionRequired) { this.subscriptionRequired = subscriptionRequired; }
    public String getObjectives() { return objectives; }
    public void setObjectives(String objectives) { this.objectives = objectives; }
    public String getLevel() { return level; }
    public void setLevel(String level) { this.level = level; }
    public String getDuration() { return duration; }
    public void setDuration(String duration) { this.duration = duration; }
    public String getContentBody() { return contentBody; }
    public void setContentBody(String contentBody) { this.contentBody = contentBody; }
}

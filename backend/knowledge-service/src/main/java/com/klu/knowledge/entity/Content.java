package com.klu.knowledge.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;

/**
 * Represents a digital knowledge resource: book, journal, or research document.
 */
@Entity
@Table(name = "contents")
public class Content {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Title is required")
    private String title;

    @Column(nullable = false)
    private String author;

    @NotBlank(message = "Category is required")
    private String category; // e.g., BOOK, JOURNAL, RESEARCH

    @Column(length = 4000)
    private String description;

    @Column(length = 2000)
    private String objectives;

    private String level = "Beginner";

    private String duration = "2 Hours";

    @Column(length = 8000)
    private String contentBody;

    // Publication information
    private String publisher;
    private Integer publicationYear;

    // Access / subscription control
    @Column(nullable = false)
    private String accessLevel = "STUDENT"; // STUDENT or ADMIN

    @Column(nullable = false, columnDefinition = "boolean default false")
    private boolean subscriptionRequired = false;

    public Content() {}

    public Content(String title, String author, String category, String description,
                   String publisher, Integer publicationYear,
                   String accessLevel, boolean subscriptionRequired) {
        this.title = title;
        this.author = author;
        this.category = category;
        this.description = description;
        this.publisher = publisher;
        this.publicationYear = publicationYear;
        this.accessLevel = accessLevel;
        this.subscriptionRequired = subscriptionRequired;
    }

    public Content(String title, String author, String category, String description,
                   String publisher, Integer publicationYear,
                   String accessLevel, boolean subscriptionRequired,
                   String objectives, String level, String duration, String contentBody) {
        this(title, author, category, description, publisher, publicationYear, accessLevel, subscriptionRequired);
        this.objectives = objectives;
        this.level = level;
        this.duration = duration;
        this.contentBody = contentBody;
    }

    // Getters and setters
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

    public String getObjectives() { return objectives; }
    public void setObjectives(String objectives) { this.objectives = objectives; }

    public String getLevel() { return level; }
    public void setLevel(String level) { this.level = level; }

    public String getDuration() { return duration; }
    public void setDuration(String duration) { this.duration = duration; }

    public String getContentBody() { return contentBody; }
    public void setContentBody(String contentBody) { this.contentBody = contentBody; }

    public String getPublisher() { return publisher; }
    public void setPublisher(String publisher) { this.publisher = publisher; }

    public Integer getPublicationYear() { return publicationYear; }
    public void setPublicationYear(Integer publicationYear) { this.publicationYear = publicationYear; }

    public String getAccessLevel() { return accessLevel; }
    public void setAccessLevel(String accessLevel) { this.accessLevel = accessLevel; }

    public boolean isSubscriptionRequired() { return subscriptionRequired; }
    public void setSubscriptionRequired(boolean subscriptionRequired) { this.subscriptionRequired = subscriptionRequired; }
}

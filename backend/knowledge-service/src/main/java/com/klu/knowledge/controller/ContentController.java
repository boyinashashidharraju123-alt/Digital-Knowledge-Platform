package com.klu.knowledge.controller;

import com.klu.knowledge.entity.Content;
import com.klu.knowledge.repository.ContentRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/content")
public class ContentController {

    private final ContentRepository repo;

    public ContentController(ContentRepository repo) {
        this.repo = repo;
    }

    /** Get all content (any authenticated user). */
    @GetMapping
    public List<Content> getAllContent() {
        return repo.findAll();
    }

    /** Get a specific content item by ID. */
    @GetMapping("/{id}")
    public ResponseEntity<Content> getById(@PathVariable Long id) {
        return repo.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /** Get content by category (case-insensitive). */
    @GetMapping("/category/{category}")
    public List<Content> getByCategory(@PathVariable String category) {
        return repo.findByCategoryIgnoreCase(category);
    }

    /** Get content by access level. */
    @GetMapping("/access/{level}")
    public List<Content> getByAccessLevel(@PathVariable String level) {
        return repo.findByAccessLevelIgnoreCase(level);
    }

    /** Search content by keyword in title, description, or author. */
    @GetMapping("/search")
    public List<Content> searchContent(@RequestParam(defaultValue = "") String q) {
        String term = q.trim().toLowerCase();
        if (term.isEmpty()) return repo.findAll();
        return repo.findAll().stream()
                .filter(c -> (c.getTitle() != null && c.getTitle().toLowerCase().contains(term))
                        || (c.getDescription() != null && c.getDescription().toLowerCase().contains(term))
                        || (c.getAuthor() != null && c.getAuthor().toLowerCase().contains(term))
                        || (c.getCategory() != null && c.getCategory().toLowerCase().contains(term)))
                .toList();
    }

    /** Internal endpoint for access-service: fetch content metadata without enforcing roles. */
    @GetMapping("/internal/{id}")
    public ResponseEntity<Content> getInternalById(@PathVariable Long id) {
        return repo.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /** Create new content (ADMIN only). */
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Content> createContent(@Valid @RequestBody Content content, Authentication auth) {
        if (content.getAuthor() == null || content.getAuthor().isBlank()) {
            content.setAuthor(auth.getName());
        }
        content.setCategory(content.getCategory().trim().toUpperCase());
        if (content.getAccessLevel() == null || content.getAccessLevel().isBlank()) {
            content.setAccessLevel("STUDENT");
        } else {
            content.setAccessLevel(content.getAccessLevel().trim().toUpperCase());
        }
        if (content.getLevel() == null || content.getLevel().isBlank()) {
            content.setLevel("Beginner");
        }
        if (content.getDuration() == null || content.getDuration().isBlank()) {
            content.setDuration("2 Hours");
        }
        if (content.getObjectives() == null || content.getObjectives().isBlank()) {
            content.setObjectives("Master core concepts, architecture patterns, and practical implementation for " + content.getTitle() + ".");
        }
        if (content.getContentBody() == null || content.getContentBody().isBlank()) {
            content.setContentBody(content.getDescription() != null && !content.getDescription().isBlank()
                    ? content.getDescription()
                    : "Comprehensive study guide for " + content.getTitle() + ".");
        }
        Content saved = repo.save(content);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    /** Update existing content (ADMIN only). */
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Content> updateContent(@PathVariable Long id, @Valid @RequestBody Content input) {
        return repo.findById(id).map(c -> {
            c.setTitle(input.getTitle());
            if (input.getAuthor() != null && !input.getAuthor().isBlank()) {
                c.setAuthor(input.getAuthor());
            }
            c.setDescription(input.getDescription());
            c.setCategory(input.getCategory().trim().toUpperCase());
            if (input.getAccessLevel() != null && !input.getAccessLevel().isBlank()) {
                c.setAccessLevel(input.getAccessLevel().trim().toUpperCase());
            }
            c.setPublisher(input.getPublisher());
            c.setPublicationYear(input.getPublicationYear());
            c.setSubscriptionRequired(input.isSubscriptionRequired());
            if (input.getObjectives() != null && !input.getObjectives().isBlank()) {
                c.setObjectives(input.getObjectives());
            }
            if (input.getLevel() != null && !input.getLevel().isBlank()) {
                c.setLevel(input.getLevel());
            }
            if (input.getDuration() != null && !input.getDuration().isBlank()) {
                c.setDuration(input.getDuration());
            }
            if (input.getContentBody() != null && !input.getContentBody().isBlank()) {
                c.setContentBody(input.getContentBody());
            }
            return ResponseEntity.ok(repo.save(c));
        }).orElse(ResponseEntity.notFound().build());
    }

    /** Delete content (ADMIN only). */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteContent(@PathVariable Long id) {
        if (!repo.existsById(id)) return ResponseEntity.notFound().build();
        repo.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    /** Get currently authenticated user info. */
    @GetMapping("/me")
    public Map<String, String> currentUser(Authentication auth) {
        return Map.of("username", auth.getName(), "authorities", auth.getAuthorities().toString());
    }
}

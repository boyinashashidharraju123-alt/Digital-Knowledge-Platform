package com.klu.usage.controller;

import com.klu.usage.dto.UsageRecordRequest;
import com.klu.usage.entity.UsageRecord;
import com.klu.usage.repository.UsageRepository;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Usage tracking controller.
 *
 * Key endpoints:
 *  POST /api/usage/record      - Record an access/read event (called internally by access-service or authenticated clients)
 *  GET  /api/usage/history     - Get current user's reading history
 *  GET  /api/usage/history/{u} - Admin: get any user's history
 *  GET  /api/usage/stats/{id}  - Content engagement statistics
 *  GET  /api/usage/summary     - Admin: aggregated platform engagement analytics
 *  GET  /api/usage/all         - Admin: all usage records
 */
@RestController
@RequestMapping("/api/usage")
public class UsageController {

    private final UsageRepository usageRepo;

    public UsageController(UsageRepository usageRepo) {
        this.usageRepo = usageRepo;
    }

    /**
     * Record a usage event.
     * Called internally by access-service when a user accesses or subscribes to content.
     * Also callable directly by a client with a valid JWT.
     */
    @PostMapping("/record")
    public ResponseEntity<UsageRecord> recordUsage(@Valid @RequestBody UsageRecordRequest req,
                                                   Authentication auth) {
        String username = (auth != null) ? auth.getName() : req.getUsername();

        UsageRecord record = new UsageRecord(username, req.getContentId(), req.getAction().trim().toUpperCase());
        record.setDurationSeconds(req.getDurationSeconds());
        UsageRecord saved = usageRepo.save(record);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    /**
     * Get reading history for the currently authenticated user.
     */
    @GetMapping("/history")
    public ResponseEntity<List<UsageRecord>> getMyHistory(Authentication auth) {
        List<UsageRecord> records = usageRepo.findByUsernameOrderByTimestampDesc(auth.getName());
        return ResponseEntity.ok(records);
    }

    /**
     * Get reading history for any user (ADMIN only).
     */
    @GetMapping("/history/{username}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<UsageRecord>> getUserHistory(@PathVariable String username) {
        List<UsageRecord> records = usageRepo.findByUsernameOrderByTimestampDesc(username);
        return ResponseEntity.ok(records);
    }

    /**
     * Get engagement statistics for a content item.
     */
    @GetMapping("/stats/{contentId}")
    public ResponseEntity<Map<String, Object>> getContentStats(@PathVariable Long contentId) {
        long totalAccesses = usageRepo.countAccessesByContentId(contentId);
        List<UsageRecord> records = usageRepo.findByContentIdOrderByTimestampDesc(contentId);
        long totalDurationSeconds = records.stream()
                .mapToLong(r -> r.getDurationSeconds() != null ? r.getDurationSeconds() : 0L)
                .sum();
        long uniqueUsers = records.stream()
                .map(UsageRecord::getUsername)
                .filter(u -> u != null && !u.isBlank())
                .distinct()
                .count();

        return ResponseEntity.ok(Map.of(
                "contentId", contentId,
                "totalAccesses", totalAccesses,
                "totalEvents", records.size(),
                "totalDurationSeconds", totalDurationSeconds,
                "uniqueUsers", uniqueUsers,
                "recentEvents", records.stream().limit(10).toList()
        ));
    }

    /**
     * Get platform-wide engagement summary (ADMIN only).
     */
    @GetMapping("/summary")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> getPlatformSummary() {
        List<UsageRecord> all = usageRepo.findAll();
        long totalDurationSeconds = all.stream()
                .mapToLong(r -> r.getDurationSeconds() != null ? r.getDurationSeconds() : 0L)
                .sum();
        long uniqueUsers = all.stream()
                .map(UsageRecord::getUsername)
                .filter(u -> u != null && !u.isBlank())
                .distinct()
                .count();

        Map<String, Long> actionBreakdown = all.stream()
                .collect(Collectors.groupingBy(
                        r -> r.getAction() != null ? r.getAction() : "UNKNOWN",
                        LinkedHashMap::new,
                        Collectors.counting()
                ));

        Map<Long, Long> contentEventCounts = all.stream()
                .filter(r -> r.getContentId() != null)
                .collect(Collectors.groupingBy(UsageRecord::getContentId, Collectors.counting()));

        return ResponseEntity.ok(Map.of(
                "totalEvents", all.size(),
                "totalDurationSeconds", totalDurationSeconds,
                "uniqueUsers", uniqueUsers,
                "actionBreakdown", actionBreakdown,
                "contentEventCounts", contentEventCounts
        ));
    }

    /**
     * Get all usage records (ADMIN only) for full audit trail, ordered newest first.
     */
    @GetMapping("/all")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<UsageRecord>> getAllRecords() {
        List<UsageRecord> all = usageRepo.findAll();
        all.sort((a, b) -> {
            if (a.getTimestamp() == null && b.getTimestamp() == null) return 0;
            if (a.getTimestamp() == null) return 1;
            if (b.getTimestamp() == null) return -1;
            return b.getTimestamp().compareTo(a.getTimestamp());
        });
        return ResponseEntity.ok(all);
    }
}

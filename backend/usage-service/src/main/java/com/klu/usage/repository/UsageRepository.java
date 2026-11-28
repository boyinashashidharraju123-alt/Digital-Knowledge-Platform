package com.klu.usage.repository;

import com.klu.usage.entity.UsageRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface UsageRepository extends JpaRepository<UsageRecord, Long> {
    List<UsageRecord> findByUsernameOrderByTimestampDesc(String username);
    List<UsageRecord> findByContentIdOrderByTimestampDesc(Long contentId);
    List<UsageRecord> findByUsernameAndAction(String username, String action);

    @Query("SELECT COUNT(u) FROM UsageRecord u WHERE u.contentId = :contentId AND u.action = 'ACCESS'")
    long countAccessesByContentId(Long contentId);
}

package com.klu.knowledge.repository;

import com.klu.knowledge.entity.Content;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ContentRepository extends JpaRepository<Content, Long> {
    List<Content> findByCategoryIgnoreCase(String category);
    List<Content> findByAccessLevelIgnoreCase(String accessLevel);
}

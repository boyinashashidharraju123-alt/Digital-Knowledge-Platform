package com.klu.access.client;

import com.klu.access.dto.ContentDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Feign client for calling knowledge-service.
 * Uses Eureka load-balancer (lb://knowledge-service).
 */
@FeignClient(name = "knowledge-service")
public interface ContentClient {

    /** Fetch content metadata by ID from knowledge-service internal endpoint. */
    @GetMapping("/api/content/internal/{id}")
    ContentDto getContentById(@PathVariable("id") Long id);
}

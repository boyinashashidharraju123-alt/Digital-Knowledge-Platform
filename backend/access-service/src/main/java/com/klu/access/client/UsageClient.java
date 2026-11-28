package com.klu.access.client;

import com.klu.access.dto.UsageRecordRequest;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

/**
 * Feign client for calling usage-service.
 * Records access events after a successful content access check.
 */
@FeignClient(name = "usage-service")
public interface UsageClient {

    /** Record a usage/access event in usage-service. */
    @PostMapping("/api/usage/record")
    void recordUsage(@RequestBody UsageRecordRequest request);
}

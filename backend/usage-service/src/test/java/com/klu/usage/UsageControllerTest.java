package com.klu.usage;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.klu.usage.dto.UsageRecordRequest;
import com.klu.usage.repository.UsageRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
@TestPropertySource(properties = {
    "spring.datasource.url=jdbc:h2:mem:testusagedb",
    "spring.jpa.hibernate.ddl-auto=create-drop",
    "jwt.secret=KLU-DigitalKnowledge-Platform-Secret-Key-2026-For-Demo-Only",
    "eureka.client.enabled=false"
})
class UsageControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UsageRepository usageRepo;

    @BeforeEach
    void setup() {
        usageRepo.deleteAll();
    }

    // ---- Record usage (public endpoint for internal service calls) ----

    @Test
    void recordUsage_withoutToken_shouldReturn201() throws Exception {
        UsageRecordRequest req = new UsageRecordRequest();
        req.setUsername("student");
        req.setContentId(1L);
        req.setAction("ACCESS");

        mockMvc.perform(post("/api/usage/record")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.action").value("ACCESS"));
    }

    @Test
    void recordUsage_withToken_shouldReturn201() throws Exception {
        UsageRecordRequest req = new UsageRecordRequest();
        req.setUsername("student");
        req.setContentId(2L);
        req.setAction("READ_START");

        mockMvc.perform(post("/api/usage/record")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_STUDENT"))
                                .jwt(j -> j.subject("student").claim("role", "STUDENT")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.username").value("student"));
    }

    // ---- History endpoints require authentication ----

    @Test
    void getMyHistory_withoutToken_shouldReturn401() throws Exception {
        mockMvc.perform(get("/api/usage/history"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void getMyHistory_withToken_shouldReturn200() throws Exception {
        // First record an event
        UsageRecordRequest req = new UsageRecordRequest();
        req.setUsername("student");
        req.setContentId(1L);
        req.setAction("ACCESS");
        mockMvc.perform(post("/api/usage/record")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)));

        // Then get history
        mockMvc.perform(get("/api/usage/history")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_STUDENT"))
                                .jwt(j -> j.subject("student").claim("role", "STUDENT"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
    }

    // ---- Admin-only endpoints ----

    @Test
    void getUserHistory_asAdmin_shouldReturn200() throws Exception {
        mockMvc.perform(get("/api/usage/history/student")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))
                                .jwt(j -> j.subject("admin").claim("role", "ADMIN"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
    }

    @Test
    void getUserHistory_asStudent_shouldReturn403() throws Exception {
        mockMvc.perform(get("/api/usage/history/admin")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_STUDENT"))
                                .jwt(j -> j.subject("student").claim("role", "STUDENT"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void getAllRecords_asAdmin_shouldReturn200() throws Exception {
        mockMvc.perform(get("/api/usage/all")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))
                                .jwt(j -> j.subject("admin").claim("role", "ADMIN"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
    }

    // ---- Content stats ----

    @Test
    void getContentStats_shouldReturn200WithAggregates() throws Exception {
        UsageRecordRequest req = new UsageRecordRequest();
        req.setUsername("student");
        req.setContentId(1L);
        req.setAction("READ_END");
        req.setDurationSeconds(180);

        mockMvc.perform(post("/api/usage/record")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/usage/stats/1")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_STUDENT"))
                                .jwt(j -> j.subject("student").claim("role", "STUDENT"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.contentId").value(1))
                .andExpect(jsonPath("$.totalAccesses").exists())
                .andExpect(jsonPath("$.totalDurationSeconds").value(180))
                .andExpect(jsonPath("$.uniqueUsers").value(1));
    }

    @Test
    void getSummary_asAdmin_shouldReturn200() throws Exception {
        mockMvc.perform(get("/api/usage/summary")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))
                                .jwt(j -> j.subject("admin").claim("role", "ADMIN"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalEvents").exists())
                .andExpect(jsonPath("$.totalDurationSeconds").exists());
    }
}

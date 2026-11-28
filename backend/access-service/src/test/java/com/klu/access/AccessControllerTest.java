package com.klu.access;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.klu.access.client.ContentClient;
import com.klu.access.client.UsageClient;
import com.klu.access.dto.ContentDto;
import com.klu.access.dto.SubscribeRequest;
import com.klu.access.repository.UserSubscriptionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_EACH_TEST_METHOD)
@TestPropertySource(properties = {
    "spring.datasource.url=jdbc:h2:mem:testaccessdb",
    "spring.jpa.hibernate.ddl-auto=create-drop",
    "jwt.secret=KLU-DigitalKnowledge-Platform-Secret-Key-2026-For-Demo-Only",
    "eureka.client.enabled=false"
})
class AccessControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserSubscriptionRepository subscriptionRepo;

    @MockitoBean
    private ContentClient contentClient;

    @MockitoBean
    private UsageClient usageClient;

    private ContentDto freeContent;
    private ContentDto paidContent;

    @BeforeEach
    void setup() {
        subscriptionRepo.deleteAll();

        freeContent = new ContentDto();
        freeContent.setId(1L);
        freeContent.setTitle("Free Book");
        freeContent.setAccessLevel("STUDENT");
        freeContent.setSubscriptionRequired(false);
        freeContent.setCategory("BOOK");

        paidContent = new ContentDto();
        paidContent.setId(2L);
        paidContent.setTitle("Premium Journal");
        paidContent.setAccessLevel("STUDENT");
        paidContent.setSubscriptionRequired(true);
        paidContent.setCategory("JOURNAL");

        Mockito.doNothing().when(usageClient).recordUsage(any());
    }

    // ---- Unauthenticated access ----

    @Test
    void checkAccess_withoutToken_shouldReturn401() throws Exception {
        mockMvc.perform(get("/api/access/check/1"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void listSubscriptions_withoutToken_shouldReturn401() throws Exception {
        mockMvc.perform(get("/api/access/subscriptions"))
                .andExpect(status().isUnauthorized());
    }

    // ---- Free content access ----

    @Test
    void checkAccess_freeContent_studentRole_shouldReturn200() throws Exception {
        Mockito.when(contentClient.getContentById(1L)).thenReturn(freeContent);

        mockMvc.perform(get("/api/access/check/1")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_STUDENT"))
                                .jwt(j -> j.subject("student").claim("role", "STUDENT"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.access").value("GRANTED"))
                .andExpect(jsonPath("$.username").value("student"));
    }

    @Test
    void checkAccess_paidContent_noSubscription_shouldReturn403() throws Exception {
        Mockito.when(contentClient.getContentById(2L)).thenReturn(paidContent);

        mockMvc.perform(get("/api/access/check/2")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_STUDENT"))
                                .jwt(j -> j.subject("student").claim("role", "STUDENT"))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("Access denied"));
    }

    // ---- Admin access ----

    @Test
    void checkAccess_paidContent_adminRole_shouldReturn200() throws Exception {
        Mockito.when(contentClient.getContentById(2L)).thenReturn(paidContent);

        mockMvc.perform(get("/api/access/check/2")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))
                                .jwt(j -> j.subject("admin").claim("role", "ADMIN"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.access").value("GRANTED"));
    }

    // ---- Content not found ----

    @Test
    void checkAccess_nonExistentContent_shouldReturn404() throws Exception {
        Mockito.when(contentClient.getContentById(anyLong()))
                .thenThrow(new RuntimeException("Not found"));

        mockMvc.perform(get("/api/access/check/999")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_STUDENT"))
                                .jwt(j -> j.subject("student").claim("role", "STUDENT"))))
                .andExpect(status().isNotFound());
    }

    // ---- Subscriptions ----

    @Test
    void subscribe_shouldReturn201() throws Exception {
        SubscribeRequest req = new SubscribeRequest();
        req.setResourceIdentifier("JOURNAL");
        req.setResourceType("CATEGORY");
        req.setExpiryDate("2027-12-31");

        mockMvc.perform(post("/api/access/subscribe")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_STUDENT"))
                                .jwt(j -> j.subject("student").claim("role", "STUDENT")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.message").value("Subscription created successfully"));
    }

    @Test
    void subscribe_duplicate_shouldReturn409() throws Exception {
        SubscribeRequest req = new SubscribeRequest();
        req.setResourceIdentifier("BOOK");
        req.setResourceType("CATEGORY");

        // First subscription
        mockMvc.perform(post("/api/access/subscribe")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_STUDENT"))
                                .jwt(j -> j.subject("student").claim("role", "STUDENT")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated());

        // Duplicate
        mockMvc.perform(post("/api/access/subscribe")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_STUDENT"))
                                .jwt(j -> j.subject("student").claim("role", "STUDENT")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isConflict());
    }

    @Test
    void listSubscriptions_shouldReturn200() throws Exception {
        mockMvc.perform(get("/api/access/subscriptions")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_STUDENT"))
                                .jwt(j -> j.subject("student").claim("role", "STUDENT"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
    }

    @Test
    void paidContent_withSubscription_shouldGrantAccess() throws Exception {
        // Subscribe first
        SubscribeRequest req = new SubscribeRequest();
        req.setResourceIdentifier("JOURNAL");
        req.setResourceType("CATEGORY");

        mockMvc.perform(post("/api/access/subscribe")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_STUDENT"))
                                .jwt(j -> j.subject("student").claim("role", "STUDENT")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated());

        // Now check access
        Mockito.when(contentClient.getContentById(2L)).thenReturn(paidContent);

        mockMvc.perform(get("/api/access/check/2")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_STUDENT"))
                                .jwt(j -> j.subject("student").claim("role", "STUDENT"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.access").value("GRANTED"));
    }

    @Test
    void checkAccess_adminLevelContent_asStudent_shouldReturn403EvenWithCategorySub() throws Exception {
        SubscribeRequest req = new SubscribeRequest();
        req.setResourceIdentifier("BOOK");
        req.setResourceType("CATEGORY");
        mockMvc.perform(post("/api/access/subscribe")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_STUDENT"))
                                .jwt(j -> j.subject("student").claim("role", "STUDENT")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated());

        ContentDto adminContent = new ContentDto();
        adminContent.setId(4L);
        adminContent.setTitle("Admin Only Book");
        adminContent.setAccessLevel("ADMIN");
        adminContent.setSubscriptionRequired(true);
        adminContent.setCategory("BOOK");

        Mockito.when(contentClient.getContentById(4L)).thenReturn(adminContent);

        mockMvc.perform(get("/api/access/check/4")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_STUDENT"))
                                .jwt(j -> j.subject("student").claim("role", "STUDENT"))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.requiredLevel").value("ADMIN"));
    }

    @Test
    void subscribe_invalidResourceType_shouldReturn400() throws Exception {
        SubscribeRequest req = new SubscribeRequest();
        req.setResourceIdentifier("JOURNAL");
        req.setResourceType("INVALID_TYPE");

        mockMvc.perform(post("/api/access/subscribe")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_STUDENT"))
                                .jwt(j -> j.subject("student").claim("role", "STUDENT")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest());
    }
}

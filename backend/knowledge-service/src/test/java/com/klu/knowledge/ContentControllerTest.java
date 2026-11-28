package com.klu.knowledge;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.klu.knowledge.entity.Content;
import com.klu.knowledge.repository.ContentRepository;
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
    "spring.datasource.url=jdbc:h2:mem:testknowledgedb",
    "spring.jpa.hibernate.ddl-auto=create-drop",
    "jwt.secret=KLU-DigitalKnowledge-Platform-Secret-Key-2026-For-Demo-Only",
    "eureka.client.enabled=false"
})
class ContentControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ContentRepository contentRepository;

    @Autowired
    private ObjectMapper objectMapper;

    @BeforeEach
    void setup() {
        contentRepository.deleteAll();
        contentRepository.save(new Content(
                "Test Book", "Test Author", "BOOK", "A test book",
                "Test Publisher", 2024, "STUDENT", false));
    }

    // ---- Unauthenticated access should be rejected ----

    @Test
    void getAllContent_withoutToken_shouldReturn401() throws Exception {
        mockMvc.perform(get("/api/content"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void getContentById_withoutToken_shouldReturn401() throws Exception {
        mockMvc.perform(get("/api/content/1"))
                .andExpect(status().isUnauthorized());
    }

    // ---- Authenticated student access ----

    @Test
    void getAllContent_withStudentToken_shouldReturn200() throws Exception {
        mockMvc.perform(get("/api/content")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_STUDENT"))
                                .jwt(j -> j.subject("student").claim("role", "STUDENT"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
    }

    @Test
    void getContentById_withStudentToken_shouldReturn200() throws Exception {
        Long id = contentRepository.findAll().get(0).getId();
        mockMvc.perform(get("/api/content/" + id)
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_STUDENT"))
                                .jwt(j -> j.subject("student").claim("role", "STUDENT"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Test Book"));
    }

    @Test
    void getContentByCategory_withStudentToken_shouldReturn200() throws Exception {
        mockMvc.perform(get("/api/content/category/BOOK")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_STUDENT"))
                                .jwt(j -> j.subject("student").claim("role", "STUDENT"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].category").value("BOOK"));
    }

    // ---- ADMIN-only create ----

    @Test
    void createContent_withAdminToken_shouldReturn201() throws Exception {
        Content newContent = new Content(
                "New Journal", "Author2", "JOURNAL", "Description",
                "Publisher2", 2025, "STUDENT", false);
        mockMvc.perform(post("/api/content")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))
                                .jwt(j -> j.subject("admin").claim("role", "ADMIN")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(newContent)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("New Journal"));
    }

    @Test
    void createContent_withStudentToken_shouldReturn403() throws Exception {
        Content newContent = new Content(
                "Forbidden Book", "Author", "BOOK", "Desc",
                "Publisher", 2024, "STUDENT", false);
        mockMvc.perform(post("/api/content")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_STUDENT"))
                                .jwt(j -> j.subject("student").claim("role", "STUDENT")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(newContent)))
                .andExpect(status().isForbidden());
    }

    // ---- Delete content ----

    @Test
    void deleteContent_withAdminToken_shouldReturn204() throws Exception {
        Long id = contentRepository.findAll().get(0).getId();
        mockMvc.perform(delete("/api/content/" + id)
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))
                                .jwt(j -> j.subject("admin").claim("role", "ADMIN"))))
                .andExpect(status().isNoContent());
    }

    @Test
    void deleteContent_withStudentToken_shouldReturn403() throws Exception {
        Long id = contentRepository.findAll().get(0).getId();
        mockMvc.perform(delete("/api/content/" + id)
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_STUDENT"))
                                .jwt(j -> j.subject("student").claim("role", "STUDENT"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void createContent_withAdminToken_withoutExplicitAuthor_shouldDefaultToAuthName() throws Exception {
        String payload = """
                {
                  "title": "Machine Learning Fundamentals",
                  "category": "BOOK",
                  "description": "Introduction to ML.",
                  "publisher": "MIT Press",
                  "publicationYear": 2025,
                  "accessLevel": "STUDENT",
                  "subscriptionRequired": false
                }
                """;
        mockMvc.perform(post("/api/content")
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))
                                .jwt(j -> j.subject("admin").claim("role", "ADMIN")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.author").value("admin"))
                .andExpect(jsonPath("$.level").value("Beginner"));
    }

    @Test
    void updateContent_withAdminToken_shouldReturn200() throws Exception {
        Long id = contentRepository.findAll().get(0).getId();
        String payload = """
                {
                  "title": "Updated Test Book",
                  "category": "JOURNAL",
                  "description": "Updated description",
                  "accessLevel": "STUDENT",
                  "subscriptionRequired": true,
                  "level": "Intermediate",
                  "duration": "4 Hours"
                }
                """;
        mockMvc.perform(put("/api/content/" + id)
                        .with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN"))
                                .jwt(j -> j.subject("admin").claim("role", "ADMIN")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Updated Test Book"))
                .andExpect(jsonPath("$.category").value("JOURNAL"))
                .andExpect(jsonPath("$.level").value("Intermediate"));
    }

    // ---- Internal endpoint (no auth required) ----

    @Test
    void internalGetById_withoutToken_shouldReturn200() throws Exception {
        Long id = contentRepository.findAll().get(0).getId();
        mockMvc.perform(get("/api/content/internal/" + id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Test Book"));
    }
}

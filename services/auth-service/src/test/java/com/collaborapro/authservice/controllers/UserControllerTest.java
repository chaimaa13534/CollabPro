package com.collaborapro.authservice.controllers;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.collaborapro.authservice.dto.AuthResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/**
 * Access-control tests for {@code GET /api/users}, the admin-only directory
 * endpoint. Exercises the three meaningful outcomes: no token (401), a member
 * token (403) and an admin token (200 with the seeded admin in the list).
 *
 * <p>Runs against the same H2 context as {@link AuthControllerTest}; the
 * {@link com.collaborapro.authservice.config.AuthSeeder dev seeder} creates the
 * {@code admin@collaborapro.test} account used by the admin case.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class UserControllerTest {

    private static final String ADMIN_EMAIL = "admin@collaborapro.test";
    private static final String ADMIN_PASSWORD = "admin12345";

    @Autowired
    MockMvc mockMvc;

    @Autowired
    ObjectMapper objectMapper;

    private static String signupBody(String email) {
        return """
                {"firstName":"Jane","lastName":"Roe","email":"%s","password":"password123"}
                """.formatted(email);
    }

    private static String loginBody(String email, String password) {
        return """
                {"email":"%s","password":"%s"}
                """.formatted(email, password);
    }

    private AuthResponse login(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody(email, password)))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readValue(result.getResponse().getContentAsString(), AuthResponse.class);
    }

    private AuthResponse signupAndLoginMember() throws Exception {
        String email = UUID.randomUUID() + "@example.com";
        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(signupBody(email)))
                .andExpect(status().isCreated());
        return login(email, "password123");
    }

    @Test
    void listWithoutTokenIsUnauthorized() throws Exception {
        mockMvc.perform(get("/api/users"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void listAsMemberIsForbidden() throws Exception {
        AuthResponse tokens = signupAndLoginMember();

        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + tokens.accessToken()))
                .andExpect(status().isForbidden());
    }

    @Test
    void listAsAdminReturnsDirectoryContainingAdmin() throws Exception {
        AuthResponse tokens = login(ADMIN_EMAIL, ADMIN_PASSWORD);

        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + tokens.accessToken()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].email").value(ADMIN_EMAIL))
                .andExpect(jsonPath("$[0].roles").value("ROLE_ADMIN"));
    }

    @Test
    void listAsAdminRejectsRefreshToken() throws Exception {
        AuthResponse tokens = login(ADMIN_EMAIL, ADMIN_PASSWORD);

        // A refresh token must not access resources, even for an admin.
        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + tokens.refreshToken()))
                .andExpect(status().isUnauthorized());
    }
}

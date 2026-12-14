package com.collaborapro.taskservice;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.collaborapro.taskservice.security.JwtProperties;
import com.collaborapro.taskservice.security.JwtService;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.List;
import javax.crypto.SecretKey;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Access-control tests for task-service: every {@code /api/**} endpoint requires
 * a valid Bearer <b>access</b> token.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class TaskSecurityTest {

    @Autowired
    MockMvc mockMvc;

    @Autowired
    ObjectMapper objectMapper;

    @Autowired
    JwtProperties jwtProperties;

    private String mintToken(String type, String email, List<String> roles) {
        SecretKey key = Keys.hmacShaKeyFor(jwtProperties.secret().getBytes(StandardCharsets.UTF_8));
        var builder = Jwts.builder()
                .subject(email)
                .issuer(jwtProperties.issuer())
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + 60_000))
                .claim(JwtService.CLAIM_TYPE, type);
        if (roles != null) {
            builder.claim(JwtService.CLAIM_ROLES, roles);
        }
        return builder.signWith(key, Jwts.SIG.HS256).compact();
    }

    @Test
    void listTasksWithoutTokenIsUnauthorized() throws Exception {
        mockMvc.perform(get("/api/tasks/project/1"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void listTasksWithAccessTokenReturnsOk() throws Exception {
        String token = mintToken(JwtService.TYPE_ACCESS, "jane@collaborapro.test", List.of("ROLE_MEMBER"));

        mockMvc.perform(get("/api/tasks/project/1")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
    }

    @Test
    void refreshTokenIsRejectedForAccess() throws Exception {
        String token = mintToken(JwtService.TYPE_REFRESH, "jane@collaborapro.test", List.of("ROLE_MEMBER"));

        mockMvc.perform(get("/api/tasks/project/1")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void createTaskWithAccessTokenIsCreated() throws Exception {
        String token = mintToken(JwtService.TYPE_ACCESS, "jane@collaborapro.test", List.of("ROLE_MEMBER"));
        var body = new java.util.LinkedHashMap<String, Object>();
        body.put("title", "Write docs");
        body.put("projectId", 1);
        body.put("creatorId", 1);
        String json = objectMapper.writeValueAsString(body);

        mockMvc.perform(post("/api/tasks")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").exists())
                .andExpect(jsonPath("$.title").value("Write docs"));
    }
}

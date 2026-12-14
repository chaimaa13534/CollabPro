package com.collaborapro.taskservice.service;

import com.collaborapro.taskservice.dto.AskProjectAssistantRequest;
import com.collaborapro.taskservice.dto.GenerateTasksRequest;
import com.collaborapro.taskservice.dto.GeneratedTaskProposal;
import com.collaborapro.taskservice.dto.ProjectAssistantResponse;
import com.collaborapro.taskservice.dto.SubtaskProposal;
import com.collaborapro.taskservice.dto.TaskResponse;
import com.collaborapro.taskservice.enums.Priority;
import com.collaborapro.taskservice.enums.TaskStatus;
import java.time.Duration;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Lazy;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * Intégration IA du task-service, via un serveur Ollama local (endpoint natif
 * {@code /api/chat}). Aucune dépendance IA ajoutée : on s'appuie sur
 * {@link RestClient} (spring-boot-starter-webmvc) et Jackson 3 fournis par
 * Spring Boot 4.
 *
 * <p>Deux fonctionnalités, toutes deux stateless et non persistantes :
 * <ul>
 *   <li>{@link #generateTasks(GenerateTasksRequest)} — propose des tâches à
 *       partir d'une description de projet (mode JSON strict).</li>
 *   <li>{@link #askProjectQuestion(AskProjectAssistantRequest)} — répond à une
 *       question en s'appuyant sur les tâches réelles du projet (RAG léger).</li>
 * </ul>
 *
 * <p>Configuration lue au niveau racine du application.yml :
 * {@code ollama.base-url}, {@code ollama.model}, {@code ollama.timeout-seconds}
 * (surchargeable par {@code OLLAMA_BASE_URL}, {@code OLLAMA_MODEL},
 * {@code OLLAMA_TIMEOUT_SECONDS}).
 */
@Service
public class TaskAiGenerationService {

    private static final Logger log = LoggerFactory.getLogger(TaskAiGenerationService.class);

    private final TaskService taskService;
    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final String model;

    public TaskAiGenerationService(
            @Lazy TaskService taskService,
            @Value("${ollama.base-url:http://localhost:11434}") String baseUrl,
            @Value("${ollama.model:llama3.2:latest}") String model,
            @Value("${ollama.timeout-seconds:180}") int timeoutSeconds) {
        this.taskService = taskService;
        this.objectMapper = new ObjectMapper();
        this.model = model;

        // Ollama peut être lent (LLM local) : on garantit au moins 180 s de read timeout.
        int effectiveReadTimeoutSeconds = Math.max(timeoutSeconds, 180);

        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(15));
        requestFactory.setReadTimeout(Duration.ofSeconds(effectiveReadTimeoutSeconds));

        this.restClient = RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(requestFactory)
                .build();
    }

    /**
     * Propose des tâches à partir d'une description de projet. Le LLM répond en
     * JSON strict ; le résultat est retourné au client sans persistance.
     */
    public List<GeneratedTaskProposal> generateTasks(GenerateTasksRequest request) {
        int maxTasks = (request.getMaxTasks() != null && request.getMaxTasks() > 0)
                ? Math.min(request.getMaxTasks(), 8)
                : 4;

        String systemPrompt = """
                Tu es un assistant chef de projet technique.
                Génère au maximum %d tâches concrètes à partir de la description fournie, avec au maximum 2 sous-tâches courtes par tâche.
                Réponds UNIQUEMENT avec un objet JSON valide suivant exactement ce schéma :
                {
                  "tasks": [
                    {
                      "title": "Titre court",
                      "description": "Description courte (1 phrase max)",
                      "priority": "LOW | MEDIUM | HIGH | URGENT",
                      "subtasks": [
                        {
                          "title": "Sous-tâche courte",
                          "description": "Détail bref"
                        }
                      ]
                    }
                  ]
                }
                Utilise uniquement : LOW, MEDIUM, HIGH, URGENT.
                """.formatted(maxTasks);

        String userPrompt = """
                Projet ID : %s
                Description : %s
                """.formatted(
                request.getProjectId() != null ? request.getProjectId() : "N/A",
                request.getProjectDescription()
        );

        Map<String, Object> body = Map.of(
                "model", model,
                "stream", false,
                "format", "json",
                "messages", List.of(
                        Map.of("role", "system", "content", systemPrompt),
                        Map.of("role", "user", "content", userPrompt)
                )
        );

        long startMs = System.currentTimeMillis();
        log.info("Appel Ollama ({}) sur /api/chat...", model);

        String rawOllamaResponse = restClient.post()
                .uri("/api/chat")
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(String.class);

        log.info("Réponse Ollama reçue en {} ms", System.currentTimeMillis() - startMs);

        if (rawOllamaResponse == null || rawOllamaResponse.isBlank()) {
            throw new IllegalStateException("Réponse vide reçue d'Ollama.");
        }

        try {
            JsonNode ollamaRoot = objectMapper.readTree(rawOllamaResponse);
            String rawContent = ollamaRoot.path("message").path("content").asText("");
            return parseProposals(rawContent);
        } catch (Exception ex) {
            throw new IllegalStateException("Erreur de lecture de la réponse Ollama : " + ex.getMessage(), ex);
        }
    }

    /**
     * Répond à une question sur un projet en s'appuyant sur ses tâches réelles
     * (statuts, échéances, assignations, derniers commentaires). Le LLM reçoit
     * le contexte en clair dans le prompt utilisateur et doit répondre sans
     * rien inventer.
     */
    public ProjectAssistantResponse askProjectQuestion(AskProjectAssistantRequest request) {
        if (request == null || request.getProjectId() == null) {
            throw new IllegalArgumentException("Le champ projectId est obligatoire.");
        }
        if (request.getQuestion() == null || request.getQuestion().isBlank()) {
            throw new IllegalArgumentException("La question ne peut pas être vide.");
        }

        List<TaskResponse> tasks = taskService.getTasksByProject(request.getProjectId());
        LocalDate today = LocalDate.now();

        long todoCount = tasks.stream().filter(t -> t.getStatus() == TaskStatus.TODO).count();
        long inProgressCount = tasks.stream().filter(t -> t.getStatus() == TaskStatus.IN_PROGRESS).count();
        long inReviewCount = tasks.stream().filter(t -> t.getStatus() == TaskStatus.IN_REVIEW).count();
        long doneCount = tasks.stream().filter(t -> t.getStatus() == TaskStatus.DONE).count();

        List<TaskResponse> overdueTasks = tasks.stream()
                .filter(t -> t.getStatus() != TaskStatus.DONE)
                .filter(t -> t.getDueDate() != null && t.getDueDate().isBefore(today))
                .toList();

        StringBuilder contextBuilder = new StringBuilder();
        contextBuilder.append("Date du jour : ").append(today).append("\n");
        contextBuilder.append("Projet ID : ").append(request.getProjectId()).append("\n");
        contextBuilder.append("Nombre total de tâches : ").append(tasks.size()).append("\n");
        contextBuilder.append("Statuts : TODO=").append(todoCount)
                .append(", IN_PROGRESS=").append(inProgressCount)
                .append(", IN_REVIEW=").append(inReviewCount)
                .append(", DONE=").append(doneCount).append("\n");
        contextBuilder.append("Tâches en retard (échéance dépassée et non DONE) : ").append(overdueTasks.size()).append("\n\n");
        contextBuilder.append("Détail des tâches :\n");

        for (TaskResponse task : tasks) {
            contextBuilder.append("- [ID=").append(task.getId()).append("] ")
                    .append(truncate(task.getTitle(), 120))
                    .append(" | Statut=").append(task.getStatus())
                    .append(" | Priorité=").append(task.getPriority())
                    .append(" | Échéance=").append(task.getDueDate() != null ? task.getDueDate() : "non définie")
                    .append(" | Assigné=").append(task.getAssigneeId() != null ? task.getAssigneeId() : "non assigné");

            if (task.getDescription() != null && !task.getDescription().isBlank()) {
                contextBuilder.append("\n  Description : ").append(truncate(task.getDescription(), 220));
            }

            if (task.getComments() != null && !task.getComments().isEmpty()) {
                List<String> recentComments = task.getComments().stream()
                        .skip(Math.max(0, task.getComments().size() - 3))
                        .map(c -> truncate(c.getContent(), 120))
                        .filter(s -> !s.isBlank())
                        .toList();
                if (!recentComments.isEmpty()) {
                    contextBuilder.append("\n  Commentaires récents : ").append(String.join(" / ", recentComments));
                }
            }
            contextBuilder.append("\n");
        }

        String systemPrompt = """
                Tu es un assistant intelligent de gestion de projet au sein de l'application CollabPro.
                Réponds à la question de l'utilisateur en t'appuyant uniquement sur les données du projet fournies.
                Sois clair, structuré et concis en français.
                Si une information demandée n'est pas présente dans les données (par exemple une date d'échéance ou un motif de blocage non mentionné), indique-le honnêtement sans inventer.
                """;

        String userPrompt = """
                Données du projet :
                %s

                Question de l'utilisateur :
                %s
                """.formatted(contextBuilder.toString(), request.getQuestion().trim());

        Map<String, Object> body = Map.of(
                "model", model,
                "stream", false,
                "messages", List.of(
                        Map.of("role", "system", "content", systemPrompt),
                        Map.of("role", "user", "content", userPrompt)
                )
        );

        long startMs = System.currentTimeMillis();
        log.info("Appel Ollama ({}) pour l'assistant projet #{}...", model, request.getProjectId());

        String rawOllamaResponse = restClient.post()
                .uri("/api/chat")
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(String.class);

        log.info("Réponse assistant reçue en {} ms", System.currentTimeMillis() - startMs);

        if (rawOllamaResponse == null || rawOllamaResponse.isBlank()) {
            throw new IllegalStateException("Réponse vide reçue d'Ollama.");
        }

        try {
            JsonNode ollamaRoot = objectMapper.readTree(rawOllamaResponse);
            String answer = ollamaRoot.path("message").path("content").asText("").trim();

            List<String> referencedTitles = tasks.stream()
                    .map(TaskResponse::getTitle)
                    .filter(title -> title != null && !title.isBlank() && answer.contains(title))
                    .distinct()
                    .toList();

            return ProjectAssistantResponse.builder()
                    .answer(answer)
                    .tasksAnalyzed(tasks.size())
                    .referencedTaskTitles(referencedTitles)
                    .build();
        } catch (Exception ex) {
            throw new IllegalStateException("Erreur lors de la lecture de la réponse de l'assistant : " + ex.getMessage(), ex);
        }
    }

    private List<GeneratedTaskProposal> parseProposals(String rawContent) {
        try {
            String jsonPart = extractJsonObject(rawContent);
            JsonNode root = objectMapper.readTree(jsonPart);
            JsonNode tasksNode = root.isArray() ? root : root.path("tasks");

            List<GeneratedTaskProposal> results = new ArrayList<>();
            if (!tasksNode.isArray()) {
                return results;
            }

            for (JsonNode node : tasksNode) {
                String title = node.path("title").asText("").trim();
                if (title.isEmpty()) {
                    continue;
                }
                String description = node.path("description").asText("").trim();
                Priority priority = parsePriority(node.path("priority").asText("MEDIUM"));

                List<SubtaskProposal> subtasks = new ArrayList<>();
                JsonNode subtasksNode = node.path("subtasks");
                if (subtasksNode.isArray()) {
                    for (JsonNode sub : subtasksNode) {
                        String subTitle = sub.path("title").asText("").trim();
                        if (!subTitle.isEmpty()) {
                            String subDesc = sub.path("description").asText("").trim();
                            subtasks.add(new SubtaskProposal(subTitle, subDesc));
                        }
                    }
                }

                results.add(new GeneratedTaskProposal(title, description, priority, subtasks));
            }

            return results;
        } catch (Exception ex) {
            throw new IllegalStateException("Impossible d'interpréter la réponse JSON d'Ollama : " + ex.getMessage(), ex);
        }
    }

    private Priority parsePriority(String rawPriority) {
        try {
            return Priority.valueOf(rawPriority.trim().toUpperCase(Locale.ROOT));
        } catch (Exception ex) {
            return Priority.MEDIUM;
        }
    }

    private String extractJsonObject(String text) {
        int start = text.indexOf('{');
        int end = text.lastIndexOf('}');
        if (start >= 0 && end > start) {
            return text.substring(start, end + 1);
        }
        return text;
    }

    private String truncate(String text, int maxLen) {
        if (text == null) {
            return "";
        }
        String cleaned = text.replaceAll("\\s+", " ").trim();
        return cleaned.length() <= maxLen ? cleaned : cleaned.substring(0, maxLen) + "...";
    }
}

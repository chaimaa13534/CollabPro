package com.collaborapro.taskservice.dto;

import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Réponse de l'assistant projet ({@code POST /api/tasks/ai/ask}) : réponse
 * rédigée par le LLM, nombre de tâches analysées et titres référencés.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProjectAssistantResponse {

    private String answer;
    private int tasksAnalyzed;
    private List<String> referencedTaskTitles;
}

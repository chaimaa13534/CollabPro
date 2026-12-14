package com.collaborapro.taskservice.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Question posée à l'assistant projet ({@code POST /api/tasks/ai/ask}). Le
 * service rassemble les tâches réelles du projet en contexte, puis interroge
 * le LLM (RAG léger, sans embeddings).
 */
@Getter
@Setter
@NoArgsConstructor
public class AskProjectAssistantRequest {

    /** Identifiant du projet sur lequel porte la question. */
    private Long projectId;

    /** Question en langage naturel. */
    private String question;
}

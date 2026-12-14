package com.collaborapro.taskservice.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Demande de génération de tâches par l'IA ({@code POST /api/tasks/ai/generate}).
 * L'utilisateur fournit une description libre du projet ; le LLM propose des
 * tâches concrètes en retour (non persistées).
 */
@Getter
@Setter
@NoArgsConstructor
public class GenerateTasksRequest {

    /** Identifiant du projet concerné (informationnel, peut être null). */
    private Long projectId;

    /** Description libre du projet à partir de laquelle planifier des tâches. */
    private String projectDescription;

    /** Nombre maximum de tâches à générer (plafonné à 8 côté serveur). */
    private Integer maxTasks = 5;
}

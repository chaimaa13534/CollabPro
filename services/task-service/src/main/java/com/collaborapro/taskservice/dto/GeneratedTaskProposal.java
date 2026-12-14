package com.collaborapro.taskservice.dto;

import com.collaborapro.taskservice.enums.Priority;
import java.util.ArrayList;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Tâche proposée par l'IA (résultat de {@code POST /api/tasks/ai/generate}).
 * Non persistée : l'utilisateur choisit ensuite de la créer via
 * {@code POST /api/tasks}.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class GeneratedTaskProposal {

    private String title;
    private String description;
    private Priority priority = Priority.MEDIUM;
    private List<SubtaskProposal> subtasks = new ArrayList<>();
}

package com.collaborapro.taskservice.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Sous-tâche proposée par l'IA, rattachée à une {@link GeneratedTaskProposal}. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SubtaskProposal {

    private String title;
    private String description;
}

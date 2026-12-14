package com.collaborapro.taskservice.controllers;

import com.collaborapro.taskservice.dto.AskProjectAssistantRequest;
import com.collaborapro.taskservice.dto.AttachmentRequest;
import com.collaborapro.taskservice.dto.AttachmentResponse;
import com.collaborapro.taskservice.dto.CommentRequest;
import com.collaborapro.taskservice.dto.CommentResponse;
import com.collaborapro.taskservice.dto.GenerateTasksRequest;
import com.collaborapro.taskservice.dto.GeneratedTaskProposal;
import com.collaborapro.taskservice.dto.ProjectAssistantResponse;
import com.collaborapro.taskservice.dto.TaskHistoryResponse;
import com.collaborapro.taskservice.dto.TaskRequest;
import com.collaborapro.taskservice.dto.TaskResponse;
import com.collaborapro.taskservice.enums.TaskStatus;
import com.collaborapro.taskservice.service.TaskAiGenerationService;
import com.collaborapro.taskservice.service.TaskService;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Task, comment, attachment and history endpoints. All endpoints require a valid
 * Bearer access token (enforced by {@code SecurityConfig}).
 */
@RestController
@RequestMapping("/api/tasks")
@RequiredArgsConstructor
public class TaskController {

    private final TaskService taskService;
    private final TaskAiGenerationService taskAiGenerationService;

    // ---- Tasks ----

    @PostMapping
    public ResponseEntity<TaskResponse> createTask(@RequestBody @Valid TaskRequest requestDTO) {
        return new ResponseEntity<>(taskService.createTask(requestDTO), HttpStatus.CREATED);
    }

    @GetMapping("/{taskId}")
    public ResponseEntity<TaskResponse> getTaskById(@PathVariable Long taskId) {
        return ResponseEntity.ok(taskService.getTaskById(taskId));
    }

    @GetMapping("/project/{projectId}")
    public ResponseEntity<List<TaskResponse>> getTasksByProject(@PathVariable Long projectId) {
        return ResponseEntity.ok(taskService.getTasksByProject(projectId));
    }

    @GetMapping("/assignee/{assigneeId}")
    public ResponseEntity<List<TaskResponse>> getTasksByAssignee(@PathVariable Long assigneeId) {
        return ResponseEntity.ok(taskService.getTasksByAssignee(assigneeId));
    }

    @GetMapping("/project/{projectId}/status")
    public ResponseEntity<List<TaskResponse>> getTasksByProjectAndStatus(
            @PathVariable Long projectId, @RequestParam TaskStatus status) {
        return ResponseEntity.ok(taskService.getTasksByProjectAndStatus(projectId, status));
    }

    @PutMapping("/{taskId}")
    public ResponseEntity<TaskResponse> updateTask(
            @PathVariable Long taskId,
            @RequestBody @Valid TaskRequest requestDTO,
            @RequestParam(required = false) Long actorUserId) {
        return ResponseEntity.ok(taskService.updateTask(taskId, requestDTO, actorUserId));
    }

    @PatchMapping("/{taskId}/status")
    public ResponseEntity<TaskResponse> updateStatus(
            @PathVariable Long taskId,
            @RequestParam TaskStatus status,
            @RequestParam Long userId) {
        return ResponseEntity.ok(taskService.updateStatus(taskId, status, userId));
    }

    @PatchMapping("/{taskId}/assign")
    public ResponseEntity<TaskResponse> assignUser(
            @PathVariable Long taskId,
            @RequestParam(required = false) Long assigneeId,
            @RequestParam Long userId) {
        return ResponseEntity.ok(taskService.assignUser(taskId, assigneeId, userId));
    }

    @DeleteMapping("/{taskId}")
    public ResponseEntity<Void> deleteTask(@PathVariable Long taskId) {
        taskService.deleteTask(taskId);
        return ResponseEntity.noContent().build();
    }

    // ---- Comments ----

    @PostMapping("/{taskId}/comments")
    public ResponseEntity<CommentResponse> addComment(
            @PathVariable Long taskId, @RequestBody @Valid CommentRequest requestDTO) {
        return new ResponseEntity<>(taskService.addComment(taskId, requestDTO), HttpStatus.CREATED);
    }

    @GetMapping("/{taskId}/comments")
    public ResponseEntity<List<CommentResponse>> getCommentsByTask(@PathVariable Long taskId) {
        return ResponseEntity.ok(taskService.getCommentsByTask(taskId));
    }

    @PutMapping("/comments/{commentId}")
    public ResponseEntity<CommentResponse> editComment(
            @PathVariable Long commentId, @RequestBody @Valid CommentRequest requestDTO) {
        return ResponseEntity.ok(taskService.editComment(commentId, requestDTO.getContent()));
    }

    @DeleteMapping("/comments/{commentId}")
    public ResponseEntity<Void> deleteComment(@PathVariable Long commentId) {
        taskService.deleteComment(commentId);
        return ResponseEntity.noContent().build();
    }

    // ---- Attachments ----

    @PostMapping("/{taskId}/attachments")
    public ResponseEntity<AttachmentResponse> addAttachment(
            @PathVariable Long taskId, @RequestBody @Valid AttachmentRequest requestDTO) {
        return new ResponseEntity<>(taskService.addAttachment(taskId, requestDTO), HttpStatus.CREATED);
    }

    @GetMapping("/{taskId}/attachments")
    public ResponseEntity<List<AttachmentResponse>> getAttachmentsByTask(@PathVariable Long taskId) {
        return ResponseEntity.ok(taskService.getAttachmentsByTask(taskId));
    }

    @DeleteMapping("/attachments/{attachmentId}")
    public ResponseEntity<Void> deleteAttachment(@PathVariable Long attachmentId) {
        taskService.deleteAttachment(attachmentId);
        return ResponseEntity.noContent().build();
    }

    // ---- History ----

    @GetMapping("/{taskId}/history")
    public ResponseEntity<List<TaskHistoryResponse>> getTaskHistory(@PathVariable Long taskId) {
        return ResponseEntity.ok(taskService.getTaskHistory(taskId));
    }

    // ---- AI (Ollama) ----

    /**
     * Génère des propositions de tâches à partir d'une description de projet.
     * Le LLM répond en JSON strict ; aucun enregistrement en base (l'appelant
     * crée ensuite les tâches choisies via {@code POST /api/tasks}).
     */
    @PostMapping("/ai/generate")
    public ResponseEntity<List<GeneratedTaskProposal>> generateTasksWithAi(
            @RequestBody GenerateTasksRequest requestDTO) {
        return ResponseEntity.ok(taskAiGenerationService.generateTasks(requestDTO));
    }

    /**
     * Pose une question à l'assistant projet : il s'appuie sur les tâches réelles
     * du projet (statuts, échéances, assignations, derniers commentaires) pour
     * répondre en français, sans rien inventer.
     */
    @PostMapping("/ai/ask")
    public ResponseEntity<ProjectAssistantResponse> askProjectAssistant(
            @RequestBody AskProjectAssistantRequest requestDTO) {
        return ResponseEntity.ok(taskAiGenerationService.askProjectQuestion(requestDTO));
    }
}

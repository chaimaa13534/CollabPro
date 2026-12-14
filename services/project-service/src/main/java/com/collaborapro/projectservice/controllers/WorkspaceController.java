package com.collaborapro.projectservice.controllers;

import com.collaborapro.projectservice.dto.ProjectRequest;
import com.collaborapro.projectservice.dto.ProjectResponse;
import com.collaborapro.projectservice.dto.WorkspaceRequest;
import com.collaborapro.projectservice.dto.WorkspaceResponse;
import com.collaborapro.projectservice.service.ProjectService;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * Workspace CRUD plus the project endpoints scoped under a workspace.
 * All endpoints require a valid Bearer access token (enforced by
 * {@code SecurityConfig}); finer RBAC can be added later with {@code @PreAuthorize}.
 */
@RestController
@RequestMapping("/api/workspaces")
@RequiredArgsConstructor
public class WorkspaceController {

    private final ProjectService projectService;

    @PostMapping
    public ResponseEntity<WorkspaceResponse> createWorkspace(@RequestBody @Valid WorkspaceRequest request) {
        return new ResponseEntity<>(projectService.createWorkspace(request), HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<List<WorkspaceResponse>> getAllWorkspaces() {
        return ResponseEntity.ok(projectService.getAllWorkspaces());
    }

    @GetMapping("/{id}")
    public ResponseEntity<WorkspaceResponse> getWorkspaceById(@PathVariable Long id) {
        return ResponseEntity.ok(projectService.getWorkspaceById(id));
    }

    @GetMapping("/owner/{ownerId}")
    public ResponseEntity<List<WorkspaceResponse>> getWorkspacesByOwner(@PathVariable Long ownerId) {
        return ResponseEntity.ok(projectService.getWorkspacesByOwner(ownerId));
    }

    @PutMapping("/{id}")
    public ResponseEntity<WorkspaceResponse> updateWorkspace(
            @PathVariable Long id, @RequestBody @Valid WorkspaceRequest request) {
        return ResponseEntity.ok(projectService.updateWorkspace(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteWorkspace(@PathVariable Long id) {
        projectService.deleteWorkspace(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{workspaceId}/projects")
    public ResponseEntity<ProjectResponse> createProject(
            @PathVariable Long workspaceId, @RequestBody @Valid ProjectRequest request) {
        return new ResponseEntity<>(projectService.createProject(workspaceId, request), HttpStatus.CREATED);
    }

    @GetMapping("/{workspaceId}/projects")
    public ResponseEntity<List<ProjectResponse>> getProjectsByWorkspace(@PathVariable Long workspaceId) {
        return ResponseEntity.ok(projectService.getProjectsByWorkspace(workspaceId));
    }
}

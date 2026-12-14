package com.collaborapro.projectservice.service;

import com.collaborapro.projectservice.dto.*;
import com.collaborapro.projectservice.entities.Project;
import com.collaborapro.projectservice.entities.ProjectMember;
import com.collaborapro.projectservice.entities.Workspace;
import com.collaborapro.projectservice.enums.ProjectStatus;
import com.collaborapro.projectservice.exceptions.ResourceNotFoundException;
import com.collaborapro.projectservice.repos.ProjectMemberRepository;
import com.collaborapro.projectservice.repos.ProjectRepository;
import com.collaborapro.projectservice.repos.WorkspaceRepository;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Workspace, project and membership operations. Read methods are
 * {@code @Transactional(readOnly = true)} and materialize response DTOs inside
 * the transaction, so lazy associations ({@code projects}, {@code members}) are
 * initialized while the Hibernate session is open and {@code open-in-view} can
 * stay off (consistent with auth-service).
 */
@Service
@RequiredArgsConstructor
@Transactional
public class ProjectService {

    private final WorkspaceRepository workspaceRepository;
    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;

    // ---- Workspaces ----

    public WorkspaceResponse createWorkspace(WorkspaceRequest request) {
        Workspace workspace = Workspace.builder()
                .name(request.getName())
                .description(request.getDescription())
                .ownerId(request.getOwnerId())
                .build();
        return toResponse(workspaceRepository.save(workspace));
    }

    @Transactional(readOnly = true)
    public List<WorkspaceResponse> getAllWorkspaces() {
        return workspaceRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public WorkspaceResponse getWorkspaceById(Long id) {
        return toResponse(findWorkspaceOrThrow(id));
    }

    @Transactional(readOnly = true)
    public List<WorkspaceResponse> getWorkspacesByOwner(Long ownerId) {
        return workspaceRepository.findByOwnerId(ownerId).stream().map(this::toResponse).toList();
    }

    public WorkspaceResponse updateWorkspace(Long id, WorkspaceRequest request) {
        Workspace existing = findWorkspaceOrThrow(id);
        existing.setName(request.getName());
        existing.setDescription(request.getDescription());
        return toResponse(workspaceRepository.save(existing));
    }

    public void deleteWorkspace(Long id) {
        workspaceRepository.delete(findWorkspaceOrThrow(id));
    }

    // ---- Projects ----

    public ProjectResponse createProject(Long workspaceId, ProjectRequest request) {
        Workspace workspace = findWorkspaceOrThrow(workspaceId);
        Project project = Project.builder()
                .name(request.getName())
                .description(request.getDescription())
                .startDate(request.getStartDate())
                .endDate(request.getEndDate())
                .status(request.getStatus() != null ? request.getStatus() : ProjectStatus.PENDING)
                .workspace(workspace)
                .build();
        return toResponse(projectRepository.save(project));
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> getProjectsByWorkspace(Long workspaceId) {
        findWorkspaceOrThrow(workspaceId);
        return projectRepository.findByWorkspaceId(workspaceId).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public ProjectResponse getProjectById(Long projectId) {
        return toResponse(findProjectOrThrow(projectId));
    }

    public ProjectResponse updateProject(Long projectId, ProjectRequest request) {
        Project existing = findProjectOrThrow(projectId);
        existing.setName(request.getName());
        existing.setDescription(request.getDescription());
        existing.setStartDate(request.getStartDate());
        existing.setEndDate(request.getEndDate());
        if (request.getStatus() != null) {
            existing.setStatus(request.getStatus());
        }
        return toResponse(projectRepository.save(existing));
    }

    public ProjectResponse updateProjectStatus(Long projectId, ProjectStatus status) {
        Project existing = findProjectOrThrow(projectId);
        existing.setStatus(status);
        return toResponse(projectRepository.save(existing));
    }

    public void deleteProject(Long projectId) {
        projectRepository.delete(findProjectOrThrow(projectId));
    }

    // ---- Project members ----

    public ProjectMemberResponse addMemberToProject(Long projectId, ProjectMemberRequest request) {
        Project project = findProjectOrThrow(projectId);
        if (projectMemberRepository.existsByProjectIdAndUserId(projectId, request.getUserId())) {
            throw new IllegalArgumentException(
                    "L'utilisateur avec l'ID " + request.getUserId()
                            + " est deja membre de ce projet.");
        }
        ProjectMember member = ProjectMember.builder()
                .userId(request.getUserId())
                .projectRole(request.getProjectRole())
                .project(project)
                .build();
        return toResponse(projectMemberRepository.save(member));
    }

    @Transactional(readOnly = true)
    public List<ProjectMemberResponse> getProjectMembers(Long projectId) {
        findProjectOrThrow(projectId);
        return projectMemberRepository.findByProjectId(projectId).stream().map(this::toResponse).toList();
    }

    public ProjectMemberResponse updateMemberRole(Long projectId, Long userId, String newRole) {
        ProjectMember member = projectMemberRepository.findByProjectIdAndUserId(projectId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Membre introuvable dans ce projet."));
        member.setProjectRole(newRole);
        return toResponse(projectMemberRepository.save(member));
    }

    public void removeMemberFromProject(Long projectId, Long userId) {
        ProjectMember member = projectMemberRepository.findByProjectIdAndUserId(projectId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Membre introuvable dans ce projet."));
        projectMemberRepository.delete(member);
    }

    // ---- helpers ----

    private Workspace findWorkspaceOrThrow(Long id) {
        return workspaceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Workspace introuvable avec l'ID : " + id));
    }

    private Project findProjectOrThrow(Long id) {
        return projectRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Projet introuvable avec l'ID : " + id));
    }

    private WorkspaceResponse toResponse(Workspace w) {
        return WorkspaceResponse.builder()
                .id(w.getId())
                .name(w.getName())
                .description(w.getDescription())
                .ownerId(w.getOwnerId())
                .createdAt(w.getCreatedAt())
                .projectCount(w.getProjects() == null ? 0 : w.getProjects().size())
                .build();
    }

    private ProjectResponse toResponse(Project p) {
        return ProjectResponse.builder()
                .id(p.getId())
                .name(p.getName())
                .description(p.getDescription())
                .startDate(p.getStartDate())
                .endDate(p.getEndDate())
                .status(p.getStatus())
                .workspaceId(p.getWorkspace() == null ? null : p.getWorkspace().getId())
                .members(p.getMembers() == null
                        ? List.of()
                        : p.getMembers().stream().map(this::toResponse).toList())
                .build();
    }

    private ProjectMemberResponse toResponse(ProjectMember m) {
        return ProjectMemberResponse.builder()
                .id(m.getId())
                .userId(m.getUserId())
                .projectRole(m.getProjectRole())
                .joinedAt(m.getJoinedAt())
                .build();
    }
}

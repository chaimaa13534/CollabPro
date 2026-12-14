# task-service

Owns the task-tracking domain of CollabPro: **tasks**, **comments**, **file
attachments** and an **audit history** of every change applied to a task. Built as
a Spring Cloud microservice on the `collaborapro-parent` BOM (Spring Boot 4,
Java 21).

## Responsibilities

- Tasks CRUD (`/api/tasks`), filtered by project, assignee or status.
- Status transitions and assignment, each recorded in the task history.
- Comments and file attachments per task.
- Audit timeline: `GET /api/tasks/{id}/history`.

Projects are owned by **project-service** (referenced by `projectId`) and users by
**auth-service** (referenced by `creatorId` / `assigneeId` / `authorId`).

## Security

Stateless JWT, identical stack to auth-service: `JwtAuthenticationFilter` verifies
the Bearer access token with the shared HS256 secret and sets the authentication
from the token claims (no database hit). Every `/api/**` endpoint requires a
valid **access** token; refresh tokens are rejected. The H2 console and the
actuator `health`/`info` endpoints are public.

## Run

Local dev uses an in-memory H2 (MySQL mode); a valid access token from
auth-service is still required:

    ./mvnw -pl services/task-service -am spring-boot:run

Docker (PostgreSQL via the `pg` profile served by the config server):

    docker compose -f infra/docker-compose.yml up --build task-service

Default port: **8083**.

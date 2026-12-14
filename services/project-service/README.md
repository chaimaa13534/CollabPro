# project-service

Owns the project domain of CollabPro: **workspaces**, **projects** and **project
membership**. Built as a Spring Cloud microservice on the `collaborapro-parent`
BOM (Spring Boot 4, Java 21).

## Responsibilities

- Workspaces CRUD (`/api/workspaces`) and a project-count summary.
- Projects CRUD scoped under a workspace (`/api/workspaces/{id}/projects`,
  `/api/projects`).
- Project membership: add / list / change role / remove
  (`/api/projects/{id}/members`).
- Project lifecycle status (`PATCH /api/projects/{id}/status?status=...`).

The `User` aggregate lives in **auth-service**; this service only stores user ids
(`ownerId`, `userId`) as foreign references.

## Security

Stateless JWT, identical stack to auth-service: `JwtAuthenticationFilter` reads
the Bearer access token, verifies it with the shared HS256 secret, and sets the
authentication from the token claims (no database hit). Every `/api/**` endpoint
requires a valid **access** token; refresh tokens are rejected. The H2 console and
the actuator `health`/`info` endpoints are public.

## Run

Local dev uses an in-memory H2 (MySQL mode); a valid access token from
auth-service is still required:

    ./mvnw -pl services/project-service -am spring-boot:run

Docker (PostgreSQL via the `pg` profile served by the config server):

    docker compose -f infra/docker-compose.yml up --build project-service

Default port: **8082**.

# config-server

> Centralized configuration for every CollabPro service. A service asks for its
> config by name, e.g. `GET http://config-server:8888/api-gateway.yml`, and the
> server answers with the merged configuration (shared `application.yml` + the
> service's own file).

## Concept illustrated
**Spring Cloud Config Server**. Configuration is externalized: instead of baking
database URLs, JWT secrets or broker addresses into each service, they live here
and can be refreshed at runtime. Two backends are wired:

| Profile | Source | When to use |
|---|---|---|
| `native` (default) | classpath folder `/config-repo` | Development, tests, no external dependency |
| `git` | a remote git repository | Production — versioned, auditable config |

## Overview
- **Port:** 8888
- **Depends on:** nothing (it is part of the foundation)
- **Config source (native):** `src/main/resources/config-repo/`
- **Endpoints:** `/actuator/health`, `/actuator/info`, `/actuator/env`

Files served (one per application name):

| File | Served to |
|---|---|
| `application.yml` | every service (shared defaults: eureka, actuator, logging) |
| `api-gateway.yml` | api-gateway (CORS, rate-limit, JWT issuer) |
| `auth-service.yml` | auth-service (port 8041, auth_db, JWT secret/issuer) |
| `project-service.yml` | project-service (port 8082, project_db) |
| `task-service.yml` | task-service (port 8083, task_db, project-service URL) |
| `ai-service.yml` | ai-service (port 8084, Gemini API key/model) |
| `notification-service.yml` | notification-service (port 8085, broker URL) |

## Run locally (native backend)
    ./mvnw -pl services/config-server spring-boot:run

Read a service's config:

    curl localhost:8888/api-gateway.yml
    curl localhost:8888/auth-service/default
    curl localhost:8888/application/default

## Switch to the git backend (production)
1. Put the files from `src/main/resources/config-repo/` into a git repository
   (e.g. `collaborapro-config`) and push it.
2. Start the server with the `git` profile and the repo URI:

       SPRING_PROFILES_ACTIVE=git \
       CONFIG_GIT_URI=https://github.com/<your-user>/collaborapro-config.git \
       ./mvnw -pl services/config-server spring-boot:run

   The server clones the repo on startup and serves configuration from it.

## Run the tests
    ./mvnw -pl services/config-server test

The test loads the context with the default `native` profile, so no git repository
and no network access are required.

## Run with Docker
    docker compose -f infra/docker-compose.yml up --build config-server

To use the git backend in Compose, set in `infra/docker-compose.yml`:

    environment:
      SPRING_PROFILES_ACTIVE: git
      CONFIG_GIT_URI: https://github.com/<your-user>/collaborapro-config.git

## Common pitfalls
- The native backend serves **classpath** files: edit the copies under
  `src/main/resources/config-repo/` and rebuild. They are not picked up live.
- A client fetches its config once at startup unless it uses `@RefreshScope` and
  triggers `/actuator/refresh`; the server does not push.
- Never commit real secrets to the git backend — use an encrypted store (Vault,
  AWS Secrets Manager) or environment placeholders `${VAR}` resolved at runtime.

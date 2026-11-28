# CollabPro

**A collaborative project-management platform built as Spring Cloud microservices —
the foundation first, the business services next.**

CollabPro is an educational-and-product reference project that takes you from
"what is a microservice?" to a resilient, observable, event-driven distributed
system, using a realistic domain: **workspaces, projects, tasks, AI-assisted
task generation and real-time notifications**.

Instead of yet another e-commerce demo, it tackles problems that naturally
require distributed-systems patterns: identity spread across services, a single
trusted entry point, shared configuration, dynamic discovery, asynchronous
notifications, and an external LLM integration.

## What you will learn

- **Service discovery & routing**: Eureka and Spring Cloud Gateway
- **Centralized configuration**: Spring Cloud Config (native and git backends)
- **Inter-service communication**: declarative REST clients with OpenFeign
- **Security at the edge**: JWT validation in the gateway, identity propagation
- **Resilience**: circuit breaker, retry, timeout and fallbacks (Resilience4J)
- **Event-driven architecture**: asynchronous messaging with a message broker
- **AI integration**: task generation and summaries with Google Gemini
- **Containerization**: Docker and Docker Compose

## Architecture

| Module | Role | Key technology | Port | Status |
|---|---|---|---|---|
| `discovery-server` | Service registry | Eureka | 8761 | Done |
| `config-server` | Centralized configuration | Spring Cloud Config | 8888 | Done |
| `api-gateway` | Single entry point, routing, header propagation | Spring Cloud Gateway (WebFlux) | 8080 | Done |
| `auth-service` | Users, roles, permissions, JWT tokens | Spring Security, JWT | 8041 | Done |
| `project-service` | Workspaces, projects, members | Spring Web, JPA | 8082 | Planned |
| `task-service` | Tasks, comments, attachments | Spring Web, JPA | 8083 | Planned |
| `ai-service` | Task generation and AI summaries | WebClient, Gemini API | 8084 | Planned |
| `notification-service` | Notifications and real-time push | WebSocket, broker | 8085 | Planned |

Each microservice owns its database (`auth_db`, `project_db`, `task_db`,
`notification_db` — MySQL). No service reads another's tables; cross-service
data goes through REST calls or asynchronous events.

```
                 ┌───────────────┐
  Angular SPA ──▶│  api-gateway  │── validate JWT, propagate identity, route
                 │   :8080       │
                 └──────┬────────┘
                        │  (routes /api/auth, /api/projects, /api/tasks,
                        │   /api/ai, /api/notifications)
          ┌─────────────┼─────────────┬─────────────┬─────────────┐
          ▼             ▼             ▼             ▼             ▼
      auth-svc     project-svc    task-svc       ai-svc      notif-svc
       :8041         :8082         :8083         :8084        :8085

   discovery-server :8761   ← every service registers here
   config-server    :8888   ← every service pulls its config here
```

## Roadmap

Each milestone has a Git tag and a lesson.

| Tag | Content |
|---|---|
| `step-00-foundation` | Parent POM, repo structure, CI — this milestone |
| `step-01-discovery` | Eureka service registry |
| `step-02-config` | Spring Cloud Config Server (native + git) |
| `step-03-gateway` | API Gateway with static routes, discovery, config import |
| `step-04-auth` | auth-service: Spring Security + JWT |
| `step-05-project` | project-service: workspaces, projects, members |
| `step-06-task` | task-service + OpenFeign call to project-service |
| `step-07-ai` | ai-service + Google Gemini integration |
| `step-08-notification` | notification-service + asynchronous events |
| `step-09-resilience` | Resilience4J on inter-service calls |
| `step-10-observability` | Tracing and metrics |

## Tech stack

Java 21 · Spring Boot 4 · Spring Cloud 2025.1 · Resilience4J ·
H2 (dev) · PostgreSQL (`pg` profile) · MySQL (`prod` profile) ·
Docker / Docker Compose · Angular 17+ (frontend) · Google Gemini API (AI).

See `POSTGRESQL.md` for running auth-service against a real PostgreSQL database.

## Repository structure

    collaborapro/
    ├── docs/            # lessons, ADRs, templates (added as the project grows)
    ├── infra/           # docker-compose and infrastructure config
    └── services/        # one folder per microservice, each with its own README
        ├── discovery-server/
        ├── config-server/
        ├── api-gateway/
        └── ...           # business services added in later milestones

Every module is independently runnable and testable, and documents itself in
its own `README.md`.

## Getting started

Prerequisites: JDK 21, Maven (or the included wrapper), Docker.

    git clone https://github.com/<your-user>/collaborapro.git
    cd collaborapro
    ./mvnw -B -ntp clean verify

### Run the foundation + auth-service

Start the three foundation services and auth-service in four terminals:

    ./mvnw -pl services/discovery-server spring-boot:run   # http://localhost:8761
    ./mvnw -pl services/config-server    spring-boot:run   # http://localhost:8888
    ./mvnw -pl services/api-gateway      spring-boot:run   # http://localhost:8080
    ./mvnw -pl services/auth-service    spring-boot:run   # http://localhost:8041

The gateway is functional as soon as it boots: its routes are defined locally
(see `services/api-gateway/src/main/resources/application.yml`) and point at the
business-service ports declared in the architecture. With auth-service running,
`/api/auth/**` is live — sign up, log in and call `/api/auth/me` through the
gateway. The remaining matched routes (`/api/projects/**`, ...) return `503`
until their services exist; unknown paths return `404`. The config server can
override or extend routes and config later.

### Run with Docker

    docker compose -f infra/docker-compose.yml up --build

## Who is this for?

Java developers who know Spring Boot basics and want to move into
microservices, and teams building a collaborative tool who want a clean,
incremental foundation.

## License

To be defined (MIT recommended for an educational project).

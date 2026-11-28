# api-gateway

> Single entry point of CollabPro: clients talk to the gateway, never to the
> services directly. It routes each `/api/<domain>/**` path to the matching
> microservice and tags every response with `X-Served-By`.

## Concept illustrated
Spring Cloud Gateway (WebFlux flavour) as a reverse proxy. A **route** =
an id + a target `uri` + **predicates** (when does it match?) + **filters**
(what do we change on the way?). **Default filters** apply to every matched
route — here, the `X-Served-By` response header.

In this milestone the routes are **static**: the address of every service is
written in the configuration and overridable per environment. The gateway also
registers with the discovery server and pulls overrides from the config server,
so switching to `lb://<service>` discovery routing later is a one-line change
per route.

## Overview
- **Port:** 8080
- **Depends on (foundation):** `discovery-server` (8761), `config-server` (8888)
- **Depends on (business, later):** auth-service (8041), project-service (8082),
  task-service (8083), ai-service (8084), notification-service (8085)
- **Runtime:** WebFlux on Netty (not Tomcat)

| Route id | Predicate | Target |
|---|---|---|
| `auth-service` | `Path=/api/auth/**` | `${auth-service.url}` |
| `project-service` | `Path=/api/projects/**` | `${project-service.url}` |
| `task-service` | `Path=/api/tasks/**` | `${task-service.url}` |
| `ai-service` | `Path=/api/ai/**` | `${ai-service.url}` |
| `notification-service` | `Path=/api/notifications/**` | `${notification-service.url}` |

Default filter: `AddResponseHeader=X-Served-By, collaborapro-api-gateway`.

Each target defaults to the architecture's localhost port and can be overridden
with the matching property (e.g. `project-service.url`) or environment variable
(e.g. `PROJECT_SERVICE_URL`) — this is what Docker Compose does.

## Run locally
Terminal 1 (optional but recommended):

    ./mvnw -pl services/discovery-server spring-boot:run
    ./mvnw -pl services/config-server    spring-boot:run

Terminal 2:

    ./mvnw -pl services/api-gateway spring-boot:run

The gateway boots even without the discovery and config servers: the config
import is `optional:`, and a missing discovery server only means the gateway
cannot use `lb://` routing (the static routes still work).

Call a business service **through the gateway** (port 8080), once it exists:

    curl -i localhost:8080/api/projects/1

Look for the `X-Served-By: collaborapro-api-gateway` response header. List the
routes the gateway knows about:

    curl localhost:8080/actuator/gateway/routes

## Run with Docker
    docker compose -f infra/docker-compose.yml up --build

## Run the tests
    ./mvnw -pl services/api-gateway test

The test starts the gateway and a stub backend standing in for
project-service, so neither the config server nor any business service needs to
run.

## Exercise
1. Switch a route's `uri` from `http://localhost:8082` to `lb://project-service`.
   What does the gateway answer while project-service is not registered with
   Eureka? (A 503 — no instance.) This is the entry point to discovery routing.
2. Add a `StripPrefix=1` filter to a route and observe how the path received by
   the backend changes (`/api/projects/1` → `/projects/1`).
3. Add a `Retry` filter so a flaky backend is retried a couple of times before
   the gateway returns a 503.

## Common pitfalls
- Spring Cloud 2025.1 renamed the properties: routes live under
  `spring.cloud.gateway.server.webflux.routes` and default filters under
  `spring.cloud.gateway.server.webflux.default-filters`. Old tutorials using
  `spring.cloud.gateway.routes` silently do nothing.
- Never add `spring-boot-starter-web` (Tomcat/MVC) next to the WebFlux gateway:
  the two models conflict and the application fails to start.
- A 404 from the gateway means no route matched; a 5xx (502/503) means a route
  matched but the backend is unreachable.

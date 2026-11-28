# discovery-server

> The CollabPro service registry. Every microservice registers here on startup;
> clients ask the registry for a service by name instead of hard-coding its address.

## Concept illustrated
**Netflix Eureka** server. A service registers itself (name + host + port + lease),
refreshes the lease periodically, and deregisters on shutdown. Any client can then
ask `http://discovery-server:8761/eureka/apps/<SERVICE-NAME>` for the live list of
instances. This is what lets the gateway route to `lb://project-service` without
knowing where `project-service` actually runs.

## Overview
- **Port:** 8761
- **Depends on:** nothing (it is the root of the foundation)
- **Dashboard:** http://localhost:8761

| Property | Value | Why |
|---|---|---|
| `eureka.client.register-with-eureka` | `false` | A standalone registry does not register with itself |
| `eureka.client.fetch-registry` | `false` | It does not need to fetch a registry either |
| `eureka.client.service-url.defaultZone` | self | Where clients should point |

## Run locally
    ./mvnw -pl services/discovery-server spring-boot:run

Open http://localhost:8761 — you will see the Eureka dashboard with an empty
"Instances currently registered with Eureka" table. The moment a client
(api-gateway, auth-service, ...) starts with the eureka client on its classpath and
`defaultZone: http://localhost:8761/eureka/`, it appears here.

## Run the tests
    ./mvnw -pl services/discovery-server test

## Run with Docker
    docker compose -f infra/docker-compose.yml up --build discovery-server

## Common pitfalls
- Eureka has **self-preservation mode** enabled by default: if it sees fewer than
  expected heartbeats it stops evicting instances (to survive a network partition).
  The dashboard shows a red banner — this is expected in development, not an error.
- A client that never appears in the registry usually has the wrong
  `defaultZone`, or the eureka client starter is not on the classpath.
- In Spring Cloud 2025.1 the eureka coordinates are
  `spring-cloud-starter-netflix-eureka-client` / `-server`.

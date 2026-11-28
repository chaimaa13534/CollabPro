# auth-service

> CollabPro's identity foundation. Owns users, roles and permissions (`auth_db`)
> and issues JWT access and refresh tokens. Every other service depends on it to
> know *who* a request is and *what* it may do — but thanks to the gateway, they
> rarely need to call it on the hot path.

## Concept illustrated
A self-contained authentication microservice with **Spring Security** in
**stateless** mode: no server-side sessions, every request carries a Bearer JWT.
Tokens are **self-contained** — they embed the user's roles and permissions, so
the API gateway can validate the token at the edge and propagate the identity
downstream without a second call.

## Overview
- **Port:** 8041
- **Depends on (foundation):** `discovery-server` (8761), `config-server` (8888)
- **Database:** `auth_db` (MySQL in production, in-memory H2 by default for dev/tests)
- **Database tables:** `users`, `roles`, `permissions`, `user_roles`, `role_permissions`

### RBAC model
```
User ──< user_roles >── Role ──< role_permissions >── Permission
```
- A **User** has many **Roles** (e.g. `ROLE_ADMIN`, `ROLE_MEMBER`).
- A **Role** has many **Permissions** (e.g. `project:read`, `task:write`).
- A user's **effective permissions** are the union of its roles' permissions.
- Role and permission collections are fetched eagerly so a fully populated
  principal is available outside a transaction (in the JWT filter, for example).

### JWT tokens (jjwt 0.12, HS256)
| Token | Lifetime | Claims | Purpose |
|---|---|---|---|
| access | `access-token-ttl-minutes` (30m) | `sub`, `iss`, `type=access`, `roles`, `permissions` | Sent on every request; validated by the gateway/this service |
| refresh | `refresh-token-ttl-days` (7d) | `sub`, `iss`, `type=refresh` | Exchanged for a new access token at `/api/auth/refresh` |

A refresh token cannot be used to access resources, and an access token cannot be
used to refresh — the `type` claim is checked in both directions.

## Endpoints
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/signup` | public | Create an account (assigned `ROLE_MEMBER`), returns tokens |
| POST | `/api/auth/login` | public | Verify credentials, returns tokens |
| POST | `/api/auth/refresh` | public | Exchange a refresh token for a new token pair |
| GET  | `/api/auth/me` | Bearer access | Current user's profile and effective permissions |

Errors follow RFC 9457 (`application/problem+json`): 409 duplicate email,
401 invalid credentials/token, 404 user not found, 400 validation, 403 forbidden.

### Example
    curl -X POST localhost:8041/api/auth/signup \
      -H 'Content-Type: application/json' \
      -d '{"firstName":"Sara","lastName":"Idrissi","email":"sara@example.com","password":"password123"}'

    # Through the gateway (port 8080):
    curl -X POST localhost:8080/api/auth/login \
      -H 'Content-Type: application/json' \
      -d '{"email":"sara@example.com","password":"password123"}'

    curl localhost:8080/api/auth/me -H 'Authorization: Bearer <accessToken>'

## Dev seeder
On startup (when `collaborapro.security.seeder.enabled=true`, the default) the
service idempotently creates:
- a small permission catalog (`project:read/write`, `task:read/write`,
  `user:read/manage`);
- two roles: `ROLE_MEMBER` (read + task write) and `ROLE_ADMIN` (everything);
- an admin account `admin@collaborapro.test` / `admin12345` (override with
  `ADMIN_EMAIL` / `ADMIN_PASSWORD`).

Disable in production with `SEEDER_ENABLED=false`.

## Run locally
For dev, run auth-service **without** the config server so it falls back to the
in-memory H2 database and the dev JWT secret:

    ./mvnw -pl services/auth-service spring-boot:run   # http://localhost:8041

H2 console: http://localhost:8041/h2-console (JDBC URL `jdbc:h2:mem:authdb`).

To use the config server (and MySQL in production), set the environment variables
from `services/config-server/src/main/resources/config-repo/auth-service.yml`
(`DB_HOST`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET`, …).

## Run the tests
    ./mvnw -pl services/auth-service test

- `JwtServiceTest` — token issue/parse/refresh detection, tampered/expired/wrong-key rejection.
- `AuthServiceTest` — signup/login/refresh logic with mocked repositories.
- `AuthControllerTest` — full flow through MockMvc + Spring Security + H2
  (signup → login → /me → refresh, plus 401/400/409 cases).

## Run with Docker
    docker compose -f infra/docker-compose.yml up --build auth-service

## Common pitfalls
- The JWT secret **must be at least 32 bytes** for HS256; `JwtService` fails fast
  otherwise. Never commit a real secret — use the `JWT_SECRET` env var.
- Never return whether an email exists on login: unknown user and wrong password
  both yield the same `InvalidCredentialsException` (401) to avoid enumeration.
- A refresh token used as a Bearer access token (or vice-versa) is rejected by the
  `type` claim, not just by the endpoint.
- Eager role/permission fetching is intentional here; do not add a second eager
  bag to `User` or Hibernate will raise a multiple-bag fetch error (use `Set`).

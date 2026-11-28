# PostgreSQL — intégration dans CollabPro

Le profil **`pg`** ajoute une base PostgreSQL réelle à `auth-service`, en complément
des deux modes existants (H2 en mémoire en local, MySQL en profil `prod`).

## Ce qui a été ajouté

| Fichier | Changement |
| --- | --- |
| `services/auth-service/pom.xml` | Dépendance `org.postgresql:postgresql` (scope `runtime`). La version est gérée par le BOM Spring Boot 4.0.8, aucun `<version>` requis. |
| `services/config-server/src/main/resources/config-repo/auth-service-pg.yml` | **Nouveau** : datasource PostgreSQL `auth_db` + `PostgreSQLDialect`. Servi par le config-server uniquement quand `auth-service` tourne avec le profil `pg`. |
| `infra/docker-compose.yml` | Nouveau service `postgres` (image `postgres:17-alpine`, base `auth_db`, healthcheck `pg_isready`) + volume `pgdata`. `auth-service` passe au profil `pg` et dépend de `postgres` (condition `service_healthy`). |
| `services/auth-service/src/main/resources/application.yml` | Commentaire mis à jour pour documenter les profils `prod` (MySQL) et `pg` (PostgreSQL). |
| `.env.example` | **Nouveau** : modèle de variables d'environnement (secrets). À copier en `.env` (gitignoré) puis éditer. `docker-compose.yml` interpole `${VAR:-default}` depuis `.env`. |

## Compatibilité JPA / PostgreSQL (vérifiée)

Les entités `User`, `Role`, `Permission` sont compatibles PostgreSQL **sans modification** :

- `@Table(name = "users")` évite le mot réservé PostgreSQL `user` (idem `roles`,
  `permissions`, tables de jointure `user_roles`, `role_permissions`).
- `GenerationType.IDENTITY` est supporté par PostgreSQL (colonnes `GENERATED ... AS IDENTITY`).
- `boolean enabled` → `BOOLEAN` (natif PostgreSQL), `Instant createdAt` → `TIMESTAMP`.
- Les collections utilisent `Set` (pas de "multiple-bag fetch").

## Lancer en PostgreSQL (Docker)

```bash
cd CollabPro
docker compose -f infra/docker-compose.yml up --build
```

Le compose démarre : `postgres` (auth_db) → `discovery-server` → `config-server` →
`auth-service` (profil `pg`) → `api-gateway`. Avec `ddl-auto: update`, Hibernate
crée les tables au premier démarrage, puis le seeder crée le compte admin
(`admin@collaborapro.test` / `admin12345`, `ROLE_ADMIN`).

Vérifier :
```bash
docker compose exec postgres psql -U collaborapro -d auth_db -c "\dt"
# tables : users, roles, permissions, user_roles, role_permissions
curl -X POST http://localhost:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@collaborapro.test","password":"admin12345"}'
# -> 200 + jetons
```

## PostgreSQL seul (un seul conteneur)

Si vous ne voulez démarrer **que la base** (sans discovery/config/auth-service/gateway)
— par exemple pour lancer `auth-service` depuis votre IDE en local —, un fichier
dédié `infra/docker-compose-postgres.yml` lance uniquement `postgres:16-alpine` :

```bash
cd CollabPro
docker compose -f infra/docker-compose-postgres.yml up -d
docker compose -f infra/docker-compose-postgres.yml ps   # -> UN seul conteneur : collaborapro-postgres
```

Puis lancez `auth-service` en local avec le profil `pg` (il se connecte à
`localhost:5432`, base `auth_db`, user `collaborapro`) :

```bash
java -jar services/auth-service/target/auth-service-0.0.1-SNAPSHOT.jar \
  --spring.profiles.active=pg
# ou depuis l'IDE : active profile = pg
```

Variables lues depuis `.env` (voir `.env.example`) : `POSTGRES_DB`, `POSTGRES_USER`,
`POSTGRES_PASSWORD`. Le volume `collaborapro-pgdata` persiste les données entre
redémarrages. Pour une base vierge : `docker compose -f infra/docker-compose-postgres.yml down -v`.

## Sécuriser les secrets avec `.env`

Les secrets (mot de passe PostgreSQL, clé JWT, mot de passe admin) ne doivent pas
rester en clair dans le compose en production. Un fichier `.env.example` est fourni
à la racine du projet :

```bash
cd CollabPro
cp .env.example .env          # crée votre .env local (gitignoré)
# éditez .env : remplacez les valeurs CHANGE_ME...
docker compose -f infra/docker-compose.yml up --build
```

`docker-compose.yml` interpole chaque secret via `${VAR:-default}` : si `.env`
existe, ses valeurs priment ; sinon, les défauts intégrés au compose s'appliquent
(la stack reste démarrable sans `.env`). `DB_USER`/`DB_PASSWORD` sont dérivés de
`POSTGRES_USER`/`POSTGRES_PASSWORD`, donc ils correspondent toujours au rôle créé
par le conteneur postgres. Le fichier `.env` est ignoré par git (`.gitignore`),
tandis que `.env.example` est versionnable (placeholders uniquement).

## Lancer en PostgreSQL sans Docker (postgres local)

```bash
# 1. base + utilisateur
psql -U postgres -c "CREATE DATABASE auth_db;"
psql -U postgres -c "CREATE USER collaborapro WITH PASSWORD 'collabpro';"
psql -U postgres -c "GRANT ALL ON DATABASE auth_db TO collaborapro;"

# 2. config-server (profile native) puis auth-service en profil pg
java -jar services/config-server/target/config-server-0.0.1-SNAPSHOT.jar
java -jar services/auth-service/target/auth-service-0.0.1-SNAPSHOT.jar \
  --spring.profiles.active=pg --spring.cloud.config.uri=http://localhost:8888
# (DB_HOST=localhost par défaut dans auth-service-pg.yml)
```

## Variables d'environnement

Toutes ces variables peuvent être définies dans `.env` (voir section ci-dessus) ;
le compose les interpole via `${VAR:-default}`.

| Variable | Défaut (compose) | Rôle |
| --- | --- | --- |
| `POSTGRES_DB` | `auth_db` | Base créée par le conteneur postgres |
| `POSTGRES_USER` | `collabpro` | Rôle PostgreSQL (utilisé aussi par auth-service) |
| `POSTGRES_PASSWORD` | `collabpro` | Mot de passe du rôle PostgreSQL |
| `SPRING_PROFILES_ACTIVE` | `pg` | Profil auth-service (`pg`=PostgreSQL, vide=H2) |
| `DB_HOST` | `postgres` (compose) / `localhost` (pg.yml) | Hôte PostgreSQL |
| `DB_PORT` | `5432` | Port PostgreSQL |
| `DB_USER` | = `POSTGRES_USER` | Utilisateur BDD (dérivé, ne pas surcharger) |
| `DB_PASSWORD` | = `POSTGRES_PASSWORD` | Mot de passe BDD (dérivé, ne pas surcharger) |
| `JWT_SECRET` | dev-only… | Clé JWT HS256 (≥ 32 caractères) |
| `SEEDER_ENABLED` | `true` | Active le seeder (rôles + admin) |
| `ADMIN_EMAIL` | `admin@collaborapro.test` | Email du compte admin seedé |
| `ADMIN_PASSWORD` | `admin12345` | Mot de passe du compte admin seedé |

## Revenir en H2 (développement rapide)

Ne pas activer de profil : `auth-service` garde l'H2 en mémoire de son propre
`application.yml`. Aucune base externe nécessaire.

## Vérification (à réaliser sur machine ayant Maven + réseau)

Le bac à sable de génération n'avait ni cache Maven ni accès réseau : la compilation
n'a pas pu y être exécutée. À vérifier sur ta machine :

```bash
cd CollabPro
./mvnw -pl services/auth-service -am -DskipTests package   # pilote PG résolu + JAR construit
docker compose -f infra/docker-compose.yml up --build        # postgres + auth-service pg
```

Si le pilote ne se résout pas, vérifier que `org.postgresql:postgresql` est bien
présent dans le BOM `spring-boot-dependencies:4.0.8` (il l'est — c'est une
dépendance gérée de longue date par Spring Boot).

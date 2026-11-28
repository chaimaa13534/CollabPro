# Fix — erreur Hibernate « Unable to determine Dialect without JDBC metadata »

## Symptôme
Au démarrage de `auth-service` (avec le config-server en route), Hibernate échoue :
```
Unable to determine Dialect without JDBC metadata
(please set 'jakarta.persistence.jdbc.url' ... or 'hibernate.dialect')
```

## Cause racine
`services/config-server/src/main/resources/config-repo/auth-service.yml` surchargeait
la datasource vers **MySQL** (`jdbc:mysql://localhost:3306/auth_db`) pour **tous** les
environnements. Dès que le config-server démarrait, `auth-service` tirait cet override,
ne joignait pas MySQL (non démarré en local) → Hibernate ne pouvait pas lire les
métadonnées JDBC → pas de dialecte → plantage.
En Docker ça marchait parce que `infra/docker-compose.yml` forçait H2 via des
variables d'environnement ; depuis l'IDE, ces variables n'existent pas.

## Correctif (déjà appliqué dans cette archive)
Pattern Spring Cloud standard : séparer le datasource par profile.

| Fichier | Changement |
| --- | --- |
| `config-repo/auth-service.yml` | Bloc `spring.datasource`/`spring.jpa` **supprimé**. Ne reste que `server.port` + JWT. Servi à tous les envs, **sans datasource** → l'H2 du service s'applique. |
| `config-repo/auth-service-prod.yml` | **Nouveau** : datasource MySQL `auth_db` + `ddl-auto`. Chargé **uniquement** avec le profile `prod`. |
| `services/auth-service/.../application.yml` | Commentaire mis à jour (datasource H2 inchangé). |
| `infra/docker-compose.yml` | Commentaire mis à jour. |

Vérifié en réel : config-server démarré + auth-service en profile **default** →
`HikariPool url=jdbc:h2:mem:authdb`, `Database dialect: H2Dialect`, health UP,
`POST /api/auth/login` → 200. Aucune trace de `Unable to determine Dialect`.

## Lancer en local (H2, pas de MySQL)

### IntelliJ
1. Arrêter config-server et auth-service.
2. `Build → Rebuild Project` (ou `Build Module 'config-server'`) pour copier les
   ressources `config-repo` mises à jour dans `target/classes`.
3. Démarrer **config-server** (`ConfigServerApplication`), attendre ~10 s.
4. Démarrer **auth-service** (`AuthServiceApplication`) → log H2 attendu ci-dessus.
5. Vérifier : `curl http://localhost:8888/auth-service/default` — la réponse **ne doit
   pas contenir** `mysql`.

> Important : la *Run Configuration* d'auth-service ne doit **pas** avoir `prod` dans
> *Active profiles*, ni `SPRING_PROFILES_ACTIVE=prod` en variables d'environnement.
> En profile default, auth-service reste sur H2 même avec le config-server en route.

### Ligne de commande (jars)
```bash
export JAVA_HOME=<ton JDK 21>
cd CollabPro
./mvnw -pl services/config-server,services/auth-service -am clean package -DskipTests
java -jar services/config-server/target/config-server-0.0.1-SNAPSHOT.jar   # :8888
java -jar services/auth-service/target/auth-service-0.0.1-SNAPSHOT.jar      # :8041
```

## Tester (Postman)
Une collection Postman importable est fournie dans `postman/` :
- `postman/CollabPro.postman_collection.json` (19 requêtes, 4 dossiers)
- `postman/CollabPro-Dev.postman_environment.json`

Import les deux dans Postman, sélectionne l'environnement « CollabPro - Dev ».
Login rapide (admin seedé) :
```
POST http://localhost:8041/api/auth/login
Content-Type: application/json
{ "email": "admin@collaborapro.test", "password": "admin12345" }
→ 200 { "accessToken": "...", "refreshToken": "...", "tokenType": "Bearer", "expiresIn": 1800 }
```
Les requêtes Login/Signup sauvegardent automatiquement les tokens dans les variables
de collection, donc `GET /api/auth/me` et `POST /api/auth/refresh` fonctionnent sans
copier-coller.

## Passer en MySQL (production)
1. Démarrer MySQL avec une base `auth_db` (user `collabpro`).
2. Lancer auth-service avec le profile `prod` :
   - CLI : `java -jar auth-service-0.0.1-SNAPSHOT.jar --spring.profiles.active=prod`
   - ou var env : `SPRING_PROFILES_ACTIVE=prod`
   - + `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `JWT_SECRET`.
3. Le config-server sert alors `auth-service-prod.yml` (datasource MySQL).

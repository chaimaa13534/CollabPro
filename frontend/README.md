# CollabPro — Frontend Angular

Interface professionnelle (login, inscription, tableau de bord) pour la plateforme
CollabPro. Angular 18 standalone components, Tailwind CSS, JWT, **icônes Lucide**,
**thème clair / sombre / système**.

## Stack

- **Angular 18** — composants standalone, signals, nouveau control flow (`@if`/`@for`), `input()` signals.
- **Tailwind CSS 3** — design par tokens sémantiques (variables CSS `:root` / `.dark`).
- **Lucide** via [`@ng-icons/lucide`](https://www.npmjs.com/package/@ng-icons/lucide) — icônes SVG cohérentes, tree-shakées (aucun emoji).
- **Reactive Forms** + validators + validation visuelle.
- **HttpClient** + intercepteur JWT (refresh transparent sur 401).
- **Lazy loading** par route.

## Système de design

Les couleurs sont définies comme des **tokens sémantiques** dans `src/styles.css`
(`:root` pour le clair, `.dark` pour le sombre) et mappées dans `tailwind.config.js` :

| Token | Usage |
| --- | --- |
| `bg` / `surface` / `surface-2` | arrière-plan / cartes / surfaces secondaires |
| `foreground` / `muted-fg` | texte principal / texte secondaire |
| `border` / `ring` | bordures / anneaux de focus |
| `brand` (indigo) | actions primaires, accents |
| `success` / `warning` / `danger` | états |

Bascule instantanée de thème, sans flash (FOUC) grâce à un script inline dans
`index.html` qui applique le thème stocké **avant** le bootstrap Angular.

Classes composants réutilisables : `cp-input`, `cp-btn-{primary,ghost,subtle,danger,icon}`,
`cp-card`, `cp-badge-{neutral,success,danger,warning,brand}`, `cp-table`, `cp-skeleton`,
`cp-nav-link` (avec barre d'accent sur l'item actif).

## Composants partagés

- `ThemeService` — préférence `light` / `dark` / `system`, persistée, synchronisée avec `<html>`.
- `PageHeaderComponent` — titre + sous-titre + slot d'actions.
- `StatCardComponent` — carte KPI (label, valeur, icône, ton).
- `DonutChartComponent` — donut SVG sans dépendance, légende incluse, état vide géré.

## Structure

```
frontend/
├── src/
│   ├── app/
│   │   ├── core/
│   │   │   ├── models/user.model.ts              # User, AuthResponse, LoginRequest, SignupRequest
│   │   │   ├── services/auth.service.ts          # login/signup/me/refresh + signals + localStorage
│   │   │   ├── services/theme.service.ts         # thème light/dark/system persistant
│   │   │   ├── guards/{auth,guest}.guard.ts      # protège /dashboard ; redirige les connectés
│   │   │   └── interceptors/auth.interceptor.ts  # Bearer + auto-refresh 401
│   │   ├── shared/components/
│   │   │   ├── toast/                             # notifications globales (icônes Lucide)
│   │   │   ├── sidebar/                           # navigation repliable + drawer mobile
│   │   │   ├── header/                            # menu + toggle thème + avatar menu
│   │   │   ├── page-header/                       # titre de page réutilisable
│   │   │   ├── stat-card/                         # carte KPI réutilisable
│   │   │   └── donut-chart/                       # donut SVG (données réelles)
│   │   ├── features/
│   │   │   ├── auth/{login,signup}/               # pages split-screen professionnelles
│   │   │   └── dashboard/
│   │   │       ├── dashboard.component.ts         # layout (sidebar + header + outlet)
│   │   │       ├── overview/                      # KPI + donut permissions + compte + raccourcis
│   │   │       ├── profile/                       # identité, rôles, permissions
│   │   │       ├── users/                         # annuaire (recherche, table, note)
│   │   │       └── settings/                      # thème (clair/sombre/système) + session
│   │   ├── app.component.ts · app.config.ts · app.routes.ts
│   ├── environments/environment.ts
│   ├── index.html · main.ts · styles.css
├── proxy.conf.json                                # /api → http://localhost:8080 (api-gateway)
├── angular.json · tailwind.config.js · tsconfig*.json
└── package.json
```

## Prérequis

- Node.js 18+ (testé avec Node 22)
- Le backend CollabPro démarré (au minimum `auth-service` + sa base PostgreSQL)

## Installation & lancement

```bash
cd CollabPro/frontend
npm install
npm start          # → http://localhost:4200  (proxy /api → :8080)
```

## Connexion à l'API

Le dev server proxyfie `/api` vers la cible définie dans `proxy.conf.json`.

| Cible souhaitée | Modification dans `proxy.conf.json` |
| --- | --- |
| Stack complète (gateway) | `"target": "http://localhost:8080"` (par défaut) |
| auth-service seul (sans gateway) | `"target": "http://localhost:8041"` |

Endpoints appelés (alignés sur `AuthController` `/api/auth`) :

| Méthode | URL | Corps | Réponse |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | `{email,password}` | `{accessToken,refreshToken,tokenType,expiresIn}` |
| POST | `/api/auth/signup` | `{firstName,lastName,email,password}` | idem |
| GET | `/api/auth/me` | — (Bearer) | `UserResponse` |
| POST | `/api/auth/refresh` | `{refreshToken}` | idem login |

## Compte de démonstration

Le seeder d'`auth-service` crée :
- **E-mail** : `admin@collaborapro.test`
- **Mot de passe** : `admin12345`
- **Rôle** : `ROLE_ADMIN`

## Fonctionnalités

- **Login / Signup** — layout split-screen (panneau marque sur desktop, formulaire
  pleine largeur sur mobile), validation reactive, afficher/masquer le mot de passe,
  indicateur de force, gestion d'erreurs serveur (401, 409, réseau), redirection.
- **Thème** — toggle dans le header + sélecteur Clair / Sombre / Système dans les
  paramètres. Persistance via `localStorage`, respect de `prefers-color-scheme`,
  application sans flash au premier rendu.
- **Dashboard** — sidebar repliable (drawer mobile, barre d'accent sur l'item actif),
  header avec menu avatar et toggle thème, vues :
  - *Overview* : KPI cards (rôles, permissions, statut, ancienneté), donut de
    répartition des permissions par domaine, carte de compte, raccourcis.
  - *Profile* : identité, rôles, permissions (avec états vides).
  - *Users* : annuaire avec recherche, table, badges de statut, note honnête sur
    l'endpoint manquant.
  - *Settings* : sélecteur de thème + session (jeton, refresh, logout).
- **Sécurité** — guard sur `/dashboard`, guard invité sur `/login`+`/signup`,
  intercepteur qui renouvelle le jeton sur 401 puis déconnecte si le refresh échoue.
- **UX** — notifications toast (icônes Lucide), animations légères (fade/slide/scale),
  états de chargement (skeletons), états vides, feedback visuel, responsive 375px → desktop.

## Build production

```bash
npm run build      # → dist/frontend/browser/
```

## Notes

- **Aucune donnée fictive** : toutes les valeurs affichées proviennent de l'API
  (`/api/auth/me`). Le donut regroupe les *vraies* permissions par préfixe de domaine.
- La page **Utilisateurs** affiche le profil connecté en aperçu : `auth-service`
  n'expose pas encore d'endpoint de liste (`GET /api/users`). Dès qu'il existera
  (réservé `ROLE_ADMIN`), la page le consommera sans changement de structure.
- Les icônes utilisent **Lucide** (`@ng-icons/lucide`), enregistrées via
  `provideIcons(...)` dans `app.config.ts`. Seules les icônes listées sont livrées.

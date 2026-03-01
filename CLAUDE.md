<!-- nx configuration start-->
<!-- Leave the start & end comments to automatically receive updates. -->

# General Guidelines for working with Nx

- For navigating/exploring the workspace, invoke the `nx-workspace` skill first - it has patterns for querying projects, targets, and dependencies
- When running tasks (for example build, lint, test, e2e, etc.), always prefer running the task through `nx` (i.e. `nx run`, `nx run-many`, `nx affected`) instead of using the underlying tooling directly
- Prefix nx commands with the workspace's package manager (e.g., `pnpm nx build`, `npm exec nx test`) - avoids using globally installed CLI
- You have access to the Nx MCP server and its tools, use them to help the user
- For Nx plugin best practices, check `node_modules/@nx/<plugin>/PLUGIN.md`. Not all plugins have this file - proceed without it if unavailable.
- NEVER guess CLI flags - always check nx_docs or `--help` first when unsure

## Scaffolding & Generators

- For scaffolding tasks (creating apps, libs, project structure, setup), ALWAYS invoke the `nx-generate` skill FIRST before exploring or calling MCP tools

## When to use nx_docs

- USE for: advanced config options, unfamiliar flags, migration guides, plugin configuration, edge cases
- DON'T USE for: basic generator syntax (`nx g @nx/react:app`), standard commands, things you already know
- The `nx-generate` skill handles generator discovery internally - don't call nx_docs just to look up generator syntax

<!-- nx configuration end-->

---

# LivraSanté — Projet

Plateforme de livraison de médicaments et parapharmacie. Monorepo Nx avec 3 applications et 4 librairies partagées.

## Architecture

```
apps/api         → NestJS 11 backend (toutes les routes, tous les rôles)
apps/dashboard   → Angular 21 standalone (Pharmacie + Admin, routing par rôle)
apps/mobile      → Ionic 8 + Angular 21 + Capacitor 8 (Client + Livreur, routing par rôle)
libs/shared/*    → models, utils, constants
libs/ui          → composants Angular partagés
```

## Stack technique

- **Runtime** : Node 22+, npm (PAS pnpm/yarn)
- **Backend** : NestJS 11, Prisma 7.4.1, PostgreSQL 16 (port **5433**), Redis 7, MinIO (S3)
- **Frontend web** : Angular 21 standalone (PAS de NgModules), Tailwind CSS ou Angular Material
- **Frontend mobile** : Ionic 8 standalone + Angular 21 + Capacitor 8 (mode Material Design)
- **Auth** : Vizyo Auth (service externe), passport-custom, JwtAuthGuard global
- **Tests** : Vitest avec `@analogjs/vitest-angular` (PAS Jest)
- **CI** : GitHub Actions (lint, typecheck, test, build via `nx affected`)

---

# Roadmap & Workflow

## IMPORTANT : Lecture obligatoire de la roadmap

AVANT de commencer à travailler sur une phase ou sous-tâche, tu DOIS :

1. **Lire le fichier roadmap correspondant** dans `docs/` :
   - Phase 1 : `@docs/phase1-setup.md`
   - Phase 2 : `@docs/phase2-app-client.md`
   - Phase 3 : `@docs/phase3-dashboard-pharmacie.md`
   - Phase 4 : `@docs/phase4-app-livreur.md`
   - Phase 5 : `@docs/phase5-dashboard-admin.md`
   - Phase 6 : `@docs/phase6-deploiement.md`

2. **Lire la section "Acquis Phase 1"** (en haut de chaque fichier phase 2-6) pour connaître ce qui est déjà en place.

3. **Ne JAMAIS recréer** ce qui est listé comme "déjà implémenté" dans les acquis.

## IMPORTANT : Mise à jour de la roadmap après chaque tâche

APRÈS avoir terminé une tâche ou un ensemble de tâches :

1. **Cocher les tâches terminées** dans le fichier roadmap de la phase en cours (`- [x]` au lieu de `- [ ]`).
2. **Mettre à jour la section "Acquis"** des phases suivantes si le travail réalisé impacte ces phases (nouveaux endpoints, services, patterns).
3. **Mettre à jour le statut** de la phase en cours si nécessaire (Non commencé → En cours → Terminé).

---

# Conventions techniques

## Backend (NestJS / apps/api)

- Guard global `JwtAuthGuard` via `APP_GUARD` — toutes les routes protégées sauf `@Public()`
- Décorateurs : `@CurrentUser()`, `@CurrentUser('id')`, `@Roles('ADMIN')`, `@Public()`
- Auth déléguée à Vizyo Auth — pas de gestion locale des mots de passe/tokens
- Prisma 7 : constructeur `PrismaClient` nécessite `{ adapter }` (driver adapter `@prisma/adapter-pg`)
- Generator Prisma : `prisma-client-js` (PAS `prisma-client`) pour compatibilité webpack
- DTOs : `class-validator` avec `!` (definite assignment) pour strict TS
- Logging : Pino (structuré JSON)
- Validation : `ValidationPipe` global, `whitelist: true`, `transform: true`
- Upload : `UploadService` avec MinIO/S3, signed URLs (300s documents santé, 3600s images produit)
- Seed config dans `prisma.config.ts` (pas dans package.json)

## Frontend Dashboard (Angular / apps/dashboard)

- Angular 21 **standalone components** — PAS d'IonicModule, PAS de NgModules
- Tailwind CSS ou Angular Material pour l'UI
- Lazy-loading par rôle : le code admin n'est jamais chargé par un pharmacien et inversement
- Layout partagé : sidebar (liens dynamiques selon rôle) + header + zone principale

## Frontend Mobile (Ionic / apps/mobile)

- Ionic 8 **standalone** : `import { IonButton, ... } from '@ionic/angular/standalone'` (PAS IonicModule)
- `provideIonicAngular({ mode: 'md' })` dans app.config.ts
- `IonicRouteStrategy` pour le routing
- Capacitor 8 plugins : camera, geolocation, push-notifications, keyboard, status-bar, splash-screen, preferences
- Storage local via `@capacitor/preferences` (PAS localStorage direct)
- Lazy-loading par rôle : code client et code livreur séparés
- Thème : primary `#1B7A4A`, secondary `#2563EB`, tertiary `#F59E0B`
- **Navigation par onglets** : `IonTabs` + `IonTabBar` + `IonTabButton` — pages d'onglets comme children, détails comme siblings
- **Lifecycle Ionic** : utiliser `ViewWillEnter` + `ionViewWillEnter()` pour recharger les données sur les tab pages (Ionic cache les pages, `ngOnInit` ne se relance pas)
- **Chat dedup** : vérifier `msg.id` avant insertion (race condition HTTP vs WebSocket)
- **Signals** : utiliser Angular `signal()` pour l'état local des composants
- **Documents de santé** : Carte Vitale obligatoire (tiers payant, juin 2025) + Mutuelle optionnelle — stockés au niveau Client (`carteVitaleUrl`, `mutuelleUrl`), `DocumentUploadComponent` réutilisable, pré-remplissage profil → wizard commande
- **Wizard contexte panier** : signal `startedFromCart` détecte si l'utilisateur vient du panier, adapte l'étape 1 du wizard (résumé panier + option ordonnance vs sélecteur binaire)
- **WebSocket race condition** : le serveur émet `ws:authenticated` après validation JWT. Le client attend cet event pour `join-order`/`join-driver` (pas `connect`, car l'auth est async)
- **Driver commission** : `DRIVER_COMMISSION_RATE = 0.8` dans `DriversService`. Toujours appliqué côté backend (getDailyStats, getOrderHistory, getEarnings). Frontend affiche `driverFee` (pas `deliveryFee * 0.8`)
- **Driver assignment** : `DriverAssignmentService` — READY → Haversine (rayon 5km) → offre au plus proche → timeout 60s → livreur suivant → retry 2min → max 15min
- **Upload metadata** : `sanitizeMetadata()` encode les caractères non-ASCII avec `encodeURIComponent()` avant envoi S3/MinIO (sinon SignatureDoesNotMatch)

## Tests

- TOUJOURS utiliser **Vitest** (PAS Jest)
- Angular : `@analogjs/vitest-angular`
- Commande : `npx nx run <project>:test` ou `npx nx affected -t test -- --run`

## Git

- Commits conventionnels : `feat(scope):`, `fix(scope):`, `docs:`, `refactor(scope):`
- Ne jamais commit les fichiers `.env`, credentials, ou secrets
- Un commit par étape logique complétée

---

# Commandes utiles

```bash
# Servir les apps
npx nx serve api              # API sur port 3000
npx nx serve dashboard        # Dashboard sur port 4200
npx nx serve mobile           # Mobile sur port 4201

# Build
npx nx build api
npx nx build dashboard
npx nx build mobile
npx nx run-many -t build      # Tout builder

# Tests & qualité
npx nx affected -t lint
npx nx affected -t typecheck
npx nx affected -t test -- --run
npx nx affected -t build

# Base de données
npx prisma migrate dev --schema=apps/api/prisma/schema.prisma
npx prisma db seed --schema=apps/api/prisma/schema.prisma
npx prisma generate --schema=apps/api/prisma/schema.prisma

# Docker
docker compose up -d          # PostgreSQL (5433), Redis (6379), MinIO (9000/9001)
```

---

# Environnement de dev

- PostgreSQL : port **5433** (PAS 5432 — PostgreSQL natif Windows occupe 5432)
- Redis : port 6379
- MinIO : port 9000 (API) / 9001 (console)
- Swagger : `http://localhost:3000/api/docs`

## Comptes de test (seed)

| Rôle      | Email                | Mot de passe   |
| --------- | -------------------- | -------------- |
| Admin     | admin@livrasante.fr  | AdminAdmin123! |
| Client    | test-new@example.com | ClientTest123! |
| Pharmacie | pharma@test.fr       | PharmaTest123! |
| Livreur   | livreur@test.fr      | DriverTest123! |

---

# Phases du projet

| Phase   | Description                  | Statut          |
| ------- | ---------------------------- | --------------- |
| Phase 1 | Setup & Infrastructure       | ✅ Terminé      |
| Phase 2 | App Mobile : Module Client   | ✅ Terminé      |
| Phase 3 | Dashboard : Module Pharmacie | ✅ Terminé      |
| Phase 4 | App Mobile : Module Livreur  | ✅ Terminé      |
| Phase 5 | Dashboard : Module Admin     | ⬜ Non commencé |
| Phase 6 | Déploiement & Production     | ⬜ Non commencé |

Détails complets dans `docs/phase{1-6}-*.md`.

---

# Style guide

> Un fichier `docs/style.md` sera créé ultérieurement pour définir les conventions UI/UX, les composants, les couleurs, la typographie et le style de code. Claude devra le relire avant chaque intervention sur le frontend.

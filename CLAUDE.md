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
- **Auth** : Vizyo Auth unifié (email/mdp + phone/OTP), passport-custom, JwtAuthGuard global
- **Tests** : Vitest avec `@analogjs/vitest-angular` (PAS Jest)
- **CI** : GitHub Actions (lint, typecheck, test, build via `nx affected`)

---

# Workflow — Phase Amélioration

Les phases 1-5 (setup → admin) sont **terminées**. Le projet est en phase d'amélioration itérative.

## Mode de travail

- **Amélioration par module** : client → pharmacie → livreur → admin (un module à la fois)
- **Commit après chaque sous-tâche** : lint + build OK avant commit
- **Demander confirmation** avant de passer à la sous-tâche suivante
- Référence des phases initiales dans `docs/phase{1-6}-*.md` (lecture seule, ne plus modifier)
- **Preview** : Ne JAMAIS lancer `preview_start` automatiquement. Uniquement sur demande explicite de l'utilisateur.

## IMPORTANT : Lire le Design System

AVANT toute intervention sur le frontend (mobile ou dashboard), LIRE :
- `docs/style.md` — Design System complet (couleurs, typo, espacements, composants)
- `apps/mobile/src/app/shared/styles/_tokens.scss` — Tokens CSS
- `apps/mobile/src/app/shared/components/index.ts` — Composants réutilisables disponibles

## IMPORTANT : Utilisation obligatoire du Design System

Toute modification ou création de composant frontend (mobile ou dashboard) DOIT :
- Utiliser les composants du Design System (`app-ls-button`, `app-ls-input`, `app-ls-card`, etc.)
- Utiliser les tokens CSS `--ls-*` (PAS de valeurs hardcodées pour couleurs, espacements, shadows, etc.)
- Utiliser les icônes métier `<ui-icon>` et illustrations `<ui-illustration>` de `@livrasante/ui`
- Utiliser les animations et classes utilitaires de `_animations.scss`
- **INTERDIT : éléments `ion-*` dans les templates de pages** — Ne JAMAIS utiliser `ion-icon`, `ion-spinner`, `ion-header`, `ion-toolbar`, `ion-title`, `ion-buttons`, `ion-back-button`, `ion-button`, `ion-input`, `ion-refresher` directement dans un template de page. Utiliser nos composants : `<ui-icon>`, `<app-ls-spinner>`, `<app-ls-page>`, `<app-ls-refresher>`, `<app-ls-button>`, `<app-ls-input>`, etc.
- **Exception `ion-content`** : encapsulé dans `LsPageComponent` (`<app-ls-page>`) — ne jamais l'utiliser directement dans une page
- Ne JAMAIS hardcoder des couleurs (`#1B7A4A`) — utiliser `var(--ls-primary-500)` ou le token correspondant
- **Dark Mode** : automatique via `prefers-color-scheme: dark`, tokens `--ls-*` surchargés dans `_tokens.scss`
- Ne PAS utiliser `dark.system.css` d'Ionic — surcharges custom dans `variables.scss`
- Tout nouveau composant : utiliser tokens CSS + ajouter `@media (prefers-color-scheme: dark)` pour les valeurs hardcodées (rgba, gradients)
- Logo : utiliser `variant="auto"` sur les pages qui doivent supporter le dark mode

## IMPORTANT : Pattern Header Gradient (obligatoire pour les full-screen pages)

Toute page full-screen (sans tab bar) DOIT utiliser le **pattern header gradient** :
- **Header** : `linear-gradient(135deg, ...)` avec `border-bottom-left/right-radius: var(--ls-radius-xl)`, texte blanc, back button et icon-circle en `rgba(255,255,255,0.2)` + `backdrop-filter: blur(4px)`
- **Couleurs par module** : Pharmacie = vert (`#145a36 → #1b7a4a → #10b981`), Téléconsultation = bleu (`#1e40af → #3b82f6 → #60a5fa`), Livraison = ambre, etc.
- **Carte flottante** sous le header : `margin-top: calc(-1 * var(--ls-space-3))` pour chevaucher le header, `box-shadow: var(--ls-shadow-lg)`, `border-radius: var(--ls-radius-lg)`, `z-index: 1`
- **Dark mode** : gradient plus sombre, ombres renforcées
- **PAS de page plate** : chaque page doit avoir du relief visuel (gradients, ombres, cartes flottantes, animations d'entrée)
- **Références** : `pharmacies.page.ts` (gradient vert + carte recherche flottante), `teleconsultation.page.ts` (gradient bleu + bannière tagline + cartes animées)

---

# Conventions techniques

## Backend (NestJS / apps/api)

- Guard global `JwtAuthGuard` via `APP_GUARD` — toutes les routes protégées sauf `@Public()`
- Décorateurs : `@CurrentUser()`, `@CurrentUser('id')`, `@Roles('ADMIN')`, `@Public()`
- **Auth unifiée Vizyo Auth** : tous les tokens (email/mdp ET phone/OTP) sont des tokens Vizyo Auth
  - `POST /auth/phone/send-otp` → délègue à Vizyo Auth `/v1/auth/otp/send`, retourne `devCode` en dev
  - `POST /auth/phone/verify-otp` → délègue à Vizyo Auth `/v1/auth/otp/verify`, retourne tokens Vizyo Auth
  - `POST /auth/complete-profile` → profil post-onboarding (protégé)
  - `JwtStrategy` : valide tous les tokens via Vizyo Auth `getMe()` (passport-custom)
  - Plus de JWT local, plus de Redis OTP, plus de Twilio direct — tout passe par Vizyo Auth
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

| Phase         | Description                  | Statut          |
| ------------- | ---------------------------- | --------------- |
| Phase 1       | Setup & Infrastructure       | ✅ Terminé      |
| Phase 2       | App Mobile : Module Client   | ✅ Terminé      |
| Phase 3       | Dashboard : Module Pharmacie | ✅ Terminé      |
| Phase 4       | App Mobile : Module Livreur  | ✅ Terminé      |
| Phase 5       | Dashboard : Module Admin     | ✅ Terminé      |
| Phase 6       | Déploiement & Production     | ⬜ Non commencé |
| Amélioration  | Refonte UX/UI + Fonctions    | 🔄 En cours     |

Phases initiales : `docs/phase{1-6}-*.md` (lecture seule).

---

# Design System & Composants UI

## Référence

- **Design System complet** : `docs/style.md`
- **Tokens SCSS** : `apps/mobile/src/app/shared/styles/_tokens.scss`
- **Mixins SCSS** : `apps/mobile/src/app/shared/styles/_mixins.scss`
- **Animations** : `apps/mobile/src/app/shared/styles/_animations.scss`

## Conventions composants partagés

### Mobile (`apps/mobile/src/app/shared/components/`)
- Préfixe : `app-ls-` (ex: `app-ls-button`, `app-ls-input`, `app-ls-card`)
- Standalone Angular components avec Ionic
- Utilisent les tokens CSS `--ls-*` du design system
- Barrel export : `shared/components/index.ts`

### Icônes & Illustrations (`libs/ui/`)
- Préfixe : `ui-` (ex: `ui-icon`, `ui-illustration`)
- SVG inline thématisés avec les couleurs du design system
- Partagés entre mobile et dashboard
- Icônes métier (pharmacie, livraison, etc.) — Ionicons reste pour les icônes système

## Palette de couleurs

- **Primary** : `#1B7A4A` (vert pharmacie)
- **Gradient CTA** : `linear-gradient(135deg, #1B7A4A, #10B981)` (vert → émeraude)
- **Secondary** : `#2563EB` (bleu, livraison/info)
- **Tertiary** : `#F59E0B` (ambre, warnings)
- Neutres : échelle gris 50-900
- Tokens : `--ls-primary-*`, `--ls-gray-*`, `--ls-shadow-*`, etc.

## Composants disponibles

| Composant               | Sélecteur              | Usage                                    |
| ----------------------- | ---------------------- | ---------------------------------------- |
| LsButton                | `app-ls-button`        | Boutons CTA, secondary, outline, ghost   |
| LsInput                 | `app-ls-input`         | Inputs de formulaire (ControlValueAccessor) |
| LsCard                  | `app-ls-card`          | Cartes (default, elevated, outlined)     |
| LsGradientHeader        | `app-ls-gradient-header` | Headers avec fond dégradé              |
| LsStatusBadge           | `app-ls-status-badge`  | Badges de statut de commande             |
| LsEmptyState            | `app-ls-empty-state`   | États vides avec illustration            |
| LsSection               | `app-ls-section`       | Sections de page avec titre + icône      |
| DocumentUpload          | `app-document-upload`  | Upload de documents (existant)           |
| Icon                    | `ui-icon`              | Icônes SVG métier                        |
| Illustration            | `ui-illustration`      | Illustrations SVG (welcome, empty, etc.) |

## Style visuel validé (Splash + Welcome = référence)

- **Police titres/taglines** : Montserrat (700-800), chargée dans `index.html`
- **Police corps** : Inter (400-600), via tokens `--ls-font-family`
- **Contraste** : fond sombre (vert foncé/noir) avec texte blanc sur le Splash, fond clair (blanc/primary-50) avec texte noir/vert sur les pages intérieures
- **Taglines** : toujours 2 lignes — ligne 1 neutre (blanc ou gris-800), ligne 2 accent (primary-300 sur fond sombre, primary-500 sur fond clair)
- **Animations** : entrée séquentielle par phases (signal), transitions CSS (pas de librairie externe)
- **Illustrations** : SVG inline via `<ui-illustration>`, animées si pertinent (animateTransform)
- **Boutons CTA** : gradient vert `--ls-gradient-cta`, toujours `app-ls-button variant="primary"`

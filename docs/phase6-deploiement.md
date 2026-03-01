# Phase 6 — Tests, Beta & Déploiement

> **Durée estimée :** 2-3 semaines
> **Priorité :** 🔴 Critique — Mise en production
> **Statut :** ⬜ Non commencé
> **Dépend de :** Phase 1 ✅ + Phase 2 ✅ + Phase 3 ✅ + Phase 4 ✅ + Phase 5 ✅ (tout le MVP est développé)

---

## 📦 Acquis Phases 1-2 — Ce qui est déjà en place

> Ces éléments sont **déjà implémentés et fonctionnels**. Ne pas les recréer.

### Infrastructure (Phase 1)

| Composant | Détails |
|-----------|---------|
| **CI/CD GitHub Actions** | `.github/workflows/ci.yml` — 4 jobs parallèles : lint, typecheck, test, build (via `nx affected`) |
| **Dockerfile.api** | Multi-stage build Node 22 Alpine, `dumb-init`, utilisateur non-root, healthcheck `GET /health` |
| **docker-compose.yml** | PostgreSQL 16 (port 5433), Redis 7 (port 6379), MinIO (ports 9000/9001) |
| **.dockerignore** | Exclut node_modules, dist, .git, .env |
| **scripts/setup.sh** | Bootstrap complet : prérequis → npm ci → docker compose up → migrate → seed |
| **README.md** | Documentation complète (architecture, setup, comptes test, commandes) |
| **Logging** | Pino (JSON structuré) via `nestjs-pino` — déjà configuré dans l'API |
| **Health endpoint** | `GET /health` avec `@Public()` — utilisé par le healthcheck Docker |
| **Swagger** | `http://localhost:3000/api/docs` — auto-généré |
| **Rate limiting** | ThrottlerGuard global via `@nestjs/throttler` |
| **Input validation** | `class-validator` + `class-transformer` avec `ValidationPipe` global |
| **Tests** | Vitest (pas Jest) — `@analogjs/vitest-angular` pour Angular, Vitest natif pour NestJS |

### Fonctionnalités implémentées et testées manuellement (Phase 2) ✅

> Tests manuels réalisés via `docs/test-flow-phase2.md` — 10 flows validés (sauf push natif, différé à post-Phase 5).

| App / Module | Statut | Détails |
|-------------|--------|---------|
| **Mobile — Client** | ✅ Testé | 9 pages (home, orders, profile, pharmacy-detail, order-new, order-detail, chat, welcome, client-tabs), 13 services, guards, interceptor, tab navigation, documents de santé (Carte Vitale obligatoire + Mutuelle optionnelle), récapitulatif enrichi, wizard contexte panier |
| **API — OrdersModule** | ✅ Testé | State machine complète validée (toutes les transitions), création, annulation, historique, re-commande via wizard, review |
| **API — PaymentsModule** | ✅ Testé | Stripe : createPaymentIntent, confirmPayment, webhook (signature), refund, capture. Cartes test : `4242...4242` (succès), `4000...0002` (refus) |
| **API — ChatModule** | ✅ Testé | Gateway Socket.io (JWT auth, rooms), messages CRUD, markAsRead, dedup côté client |
| **API — NotificationsModule** | ⚠️ Partiel | Firebase Admin SDK ok en mode fallback (console.log), FCM token CRUD. Push natif à tester sur device |
| **API — ClientsModule** | ✅ Testé | CRUD profil, CRUD adresses |
| **API — PharmaciesModule** | ✅ Testé | Liste géoloc (Haversine), détail, catalogue filtré + paginé |
| **Guide de test** | ✅ Rédigé | `docs/test-flow-phase2.md` — script E2E manuel complet avec checklist de validation |

### Fonctionnalités implémentées (Phase 3 — Dashboard Pharmacie) ✅

| Module | Statut | Détails |
|--------|--------|---------|
| **Dashboard — Pharmacie** | ✅ Testé | Layout partagé (sidebar + header), inscription wizard, gestion commandes (accept/refuse/set-price/ready), catalogue CRUD, chat temps réel, statistiques, paramètres |

### Fonctionnalités implémentées (Phase 4 — Module Livreur) ✅

| Module | Statut | Détails |
|--------|--------|---------|
| **Mobile — Livreur** | ✅ Testé E2E | Inscription KYC multi-étapes, page pending, toggle disponibilité, mission modal (timer 60s), flow livraison complet (6 étapes), historique + gains + profil, 4 onglets |
| **API — DriversModule** | ✅ Testé | CRUD profil, availability toggle, GPS location (WebSocket), historique paginé, gains agrégés, note moyenne |
| **API — DriverAssignment** | ✅ Testé E2E | Haversine distance, rayon 5km, timeout 60s, retry 2min, max 15min, commission 80% |
| **API — Upload livreur** | ✅ Testé | Endpoints driver-id, driver-kbis, driver-vehicle, sanitizeMetadata (non-ASCII fix) |
| **WebSocket driver** | ✅ Testé | join-driver, location-update, new-mission, mission-response, ws:authenticated (race condition fix) |

### Fonctionnalités implémentées (Phase 5 — Dashboard Admin) ✅

| Module | Statut | Détails |
|--------|--------|---------|
| **API — AdminModule** | ✅ Testé | 20+ endpoints (CRUD pharmacies/drivers/clients, orders force-status/reassign/refund/notes, payments, settings), `@Roles('ADMIN')`, audit logging |
| **Dashboard — Admin KPIs** | ✅ Testé | Compteurs (pharmacies, livreurs, clients, commandes), revenus (jour/semaine/mois), KPIs opérationnels (temps livraison, taux acceptation/complétion, note), graphiques CSS bars (commandes/jour, répartition statuts, top 5 pharmacies) |
| **Dashboard — Pharmacies** | ✅ Testé | Liste filtrée (status/ville/recherche) + détail avec licence, historique, actions (valider/refuser+modale/bloquer/débloquer) |
| **Dashboard — Livreurs** | ✅ Testé | Liste filtrée (status/véhicule/recherche) + détail avec documents KYC (signed URLs), stats, actions (valider/refuser doc+modale/bloquer/débloquer) |
| **Dashboard — Clients** | ✅ Testé | Liste avec recherche + détail avec adresses, documents, historique, actions (bloquer/débloquer) |
| **Dashboard — Commandes** | ✅ Testé | Liste filtrée (statut/dates/pharmacie/livreur) + détail avec timeline, chat read-only, notes admin, modales (forcer statut, réassigner, rembourser) |
| **Dashboard — Paiements** | ✅ Testé | Résumé (total/commissions/payouts), sélecteur période, table paginée, statuts `confirmed` + `succeeded` |
| **Dashboard — Paramètres** | ✅ Testé | Formulaire tarification (8 champs), zones de service (dynamique), assignation livreurs (3 champs), sauvegarde via Settings key/value |
| **AdminService frontend** | ✅ | Service HTTP complet (getDashboard, CRUD toutes entités, getPayments/Summary, get/updateSettings) |

---

## 🎯 Objectifs

Stabiliser l'application avec une couverture de tests solide, effectuer un beta-test en conditions réelles à Toulouse (5-10 pharmacies), corriger les bugs, puis déployer sur les stores (Android/iOS) et en production web. Mettre en place le monitoring et la maintenance.

---

## 📋 Tâches détaillées

### 6.1 — Tests automatisés

#### Tests unitaires (Vitest — pas Jest)

> **Note :** Le monorepo utilise **Vitest** partout (pas Jest). Backend NestJS + Frontend Angular via `@analogjs/vitest-angular`.

- [ ] **Backend `apps/api` (NestJS)** — Couverture cible : > 80%
  - Services : AuthService, VizgoAuthService, OrdersService, PaymentsService, DriversService, UploadService
  - Guards : JwtAuthGuard (passport-custom), RolesGuard
  - Filtres : VizgoAuthExceptionFilter
  - Algorithme d'assignation livreurs
  - State machine des commandes (toutes les transitions valides + invalides)
  - Calcul des frais de livraison
  - Calcul des commissions

- [ ] **Frontend `apps/dashboard` (Angular — Pharmacie + Admin)** — Couverture cible : > 60%
  - Services critiques : AuthService, WebSocketService
  - Composants clés : OrderDetail, CatalogForm, KpiCard
  - Pipes et utilitaires

- [ ] **Frontend `apps/mobile` (Ionic/Angular — Client + Livreur)** — Couverture cible : > 60%
  - Services critiques : AuthService, CartService, WebSocketService, GeolocationService, DriverLocationService
  - Composants clés : OrderCard, AddressForm, ChatMessage, MissionCard
  - Pipes et utilitaires

#### Tests d'intégration

- [ ] **API (Supertest + Prisma 7)** — Base de test séparée
  > Note : Prisma 7 utilise le Driver Adapter pattern (`@prisma/adapter-pg` + `pg`). Le `PrismaService` injecte l'adapter dans le constructeur.
  - Flow complet d'inscription client → commande → paiement → livraison
  - Flow inscription pharmacie → validation admin → réception commande
  - Flow inscription livreur → validation KYC → mission
  - Authentification Vizyo Auth : login, refresh, logout, getMe, permissions
  - Upload de fichiers (S3/MinIO)
  - WebSocket : connexion, événements, reconnexion

- [ ] **Base de données**
  - Migrations : vérifier que up + down fonctionnent
  - Seed : vérifier que les données de test sont cohérentes
  - Contraintes d'intégrité (clés étrangères, unicité)

#### Tests E2E (Playwright)

- [ ] **`apps/mobile` — Module Client (web/PWA)**
  - Écran d'accueil → choix "Je suis client"
  - Inscription complète + vérification OTP (mock Twilio)
  - Commande avec ordonnance (upload + pharmacie + paiement mock)
  - Commande parapharmacie seule
  - Suivi commande (mock WebSocket)
  - Chat (envoi + réception)
  - Historique + re-commande

- [ ] **`apps/mobile` — Module Livreur (web)**
  - Écran d'accueil → choix "Je suis livreur"
  - Inscription KYC multi-étapes
  - Toggle disponibilité
  - Acceptation de mission + flow de livraison

- [ ] **`apps/dashboard` — Module Pharmacie**
  - Connexion (login partagé) + redirection pharmacie
  - Vue d'ensemble + réception commande
  - Validation / refus ordonnance
  - Gestion catalogue (CRUD produit)

- [ ] **`apps/dashboard` — Module Admin**
  - Connexion (login partagé) + redirection admin
  - KPIs + vue d'ensemble
  - Validation d'une pharmacie
  - Validation d'un livreur (KYC)
  - Vue commande + actions

---

### 6.2 — Tests manuels & QA

- [ ] **Checklist de test par plateforme :**
  - [ ] Web (Chrome, Firefox, Safari)
  - [ ] Android (APK sur appareil réel)
  - [ ] iOS (TestFlight si possible, sinon simulateur)

- [ ] **Points de vérification critiques :**
  - [ ] Inscription/connexion sur chaque plateforme
  - [ ] Upload ordonnance via caméra (mobile) et fichier (web)
  - [ ] Géolocalisation et carte (permissions, affichage)
  - [ ] Paiement Stripe (mode test avec cartes de test)
  - [ ] Notifications push (mobile)
  - [ ] WebSocket (suivi temps réel, chat, reconnexion après perte réseau)
  - [ ] Responsive : tester sur différentes tailles d'écran
  - [ ] Mode hors ligne : messages d'erreur clairs, pas de crash
  - [ ] Performance : temps de chargement initial < 3 secondes
  - [ ] Accessibilité : contraste, taille des boutons tactiles (48px min)

---

### 6.3 — Beta test Toulouse

- [ ] **Préparation (1 semaine avant)**
  - Recruter 5-10 pharmacies partenaires à Toulouse
  - Recruter 10-15 livreurs bêta-testeurs
  - Recruter 20-30 clients bêta-testeurs (amis, famille, contacts)
  - Créer un canal de feedback (groupe WhatsApp ou Slack dédié)
  - Préparer un formulaire de rapport de bug simple (Google Forms)
  - Déployer en environnement de staging (identique à la prod)

- [ ] **Phase beta (1-2 semaines)**
  - Jour 1-3 : tests avec pharmacies seules (inscription, catalogue, dashboard)
  - Jour 4-7 : tests avec pharmacies + livreurs (circuit complet pharmacie → livreur)
  - Jour 7-14 : tests complets avec clients (commandes réelles, paiements réels en mode test)
  - Collecter les feedbacks quotidiennement
  - Corriger les bugs bloquants en priorité
  - Documenter les améliorations pour la V2

- [ ] **Métriques à surveiller pendant la beta :**
  - Taux de crash
  - Temps moyen de livraison
  - Taux de complétion des commandes
  - Bugs par catégorie (critique, majeur, mineur)
  - NPS (Net Promoter Score) des bêta-testeurs

---

### 6.4 — Préparation au déploiement

#### Infrastructure de production

- [ ] **VPS Hostinger** (configuration initiale)
  - Ubuntu 24.04 LTS
  - Docker + Docker Compose
  - Nginx comme reverse proxy (+ SSL Let's Encrypt)
  - Fail2ban pour la sécurité SSH
  - UFW firewall (ports 80, 443, 22 uniquement)

- [ ] **docker-compose.production.yml :**
  > Note : Le `Dockerfile.api` multi-stage (Phase 1) est déjà prêt. Il build via Nx, prune les dépendances, et utilise `dumb-init` + un utilisateur non-root. Adapter le contexte de build.
  ```yaml
  services:
    api:
      build:
        context: .
        dockerfile: Dockerfile.api   # ✅ Déjà créé en Phase 1
      restart: always
      environment:
        NODE_ENV: production
      depends_on: [postgres, redis]
      healthcheck:
        test: ["CMD", "wget", "-qO-", "http://localhost:3000/health"]

    postgres:
      image: postgres:16-alpine      # ✅ Même image qu'en dev
      restart: always
      volumes: [pgdata:/var/lib/postgresql/data]

    redis:
      image: redis:7-alpine          # ✅ Même image qu'en dev
      restart: always

    # MinIO remplacé par un stockage S3 compatible HDS en production
    # (réglementation données de santé)

    nginx:
      image: nginx:alpine
      ports: ["80:80", "443:443"]
      volumes:
        - ./nginx.conf:/etc/nginx/nginx.conf
        - /etc/letsencrypt:/etc/letsencrypt
  ```

- [ ] **Nginx configuration :**
  - `api.livrasante.fr` → proxy vers le backend NestJS (`apps/api`)
  - `app.livrasante.fr` → fichiers statiques de l'app mobile/PWA (`apps/mobile`)
  - `dashboard.livrasante.fr` → dashboard pharmacie + admin (`apps/dashboard`)
  - WebSocket proxy pour Socket.io
  - Headers de sécurité (HSTS, CSP, X-Frame-Options)
  - Compression gzip/brotli

- [ ] **Domaine & DNS**
  - Acheter `livrasante.fr` (ou .com)
  - Configurer les sous-domaines : `api`, `app`, `dashboard` (A records vers le VPS)
  - Certificats SSL via Certbot (Let's Encrypt)

- [ ] **Sauvegardes**
  - Backup automatique PostgreSQL quotidien (cron + pg_dump)
  - Rétention 30 jours
  - Test de restauration

---

#### CI/CD complet

> **Déjà en place (Phase 1) :** `.github/workflows/ci.yml` avec 4 jobs parallèles (lint, typecheck, test, build) via `nx affected`. Ajouter le workflow de déploiement.

- [ ] **GitHub Actions — Workflow de déploiement** (`.github/workflows/deploy.yml`) :
  ```
  push sur main → CI existant (lint, test, build) → Deploy sur VPS (SSH + Docker)
  ```
  - Build de l'image Docker via `Dockerfile.api` (✅ déjà créé)
  - Push vers GitHub Container Registry (ou Docker Hub)
  - SSH sur le VPS : pull images + docker-compose up
  - Migration Prisma automatique (`npx prisma migrate deploy`)
  - Health check post-déploiement (`GET /health`)
  - Rollback automatique si le health check échoue

- [ ] **Workflow de release mobile :**
  - Build Android APK/AAB via GitHub Actions
  - Upload automatique vers Google Play Console (Fastlane)
  - Build iOS via GitHub Actions (nécessite un Mac runner ou Codemagic)

---

### 6.5 — Déploiement stores

#### Google Play Store (Android)

- [ ] Créer un compte Google Play Developer (25$ une fois)
- [ ] Préparer les assets :
  - Icône de l'app (512x512)
  - Screenshots (minimum 2, recommandé 8) — téléphone + tablette
  - Feature graphic (1024x500)
  - Description courte (80 chars) + description longue
  - Catégorie : Santé & Forme
  - Classification du contenu (questionnaire Google)
  - Politique de confidentialité (URL obligatoire)
- [ ] Build de l'AAB signé (`npx cap build android`)
- [ ] Configurer le signing key (keystore)
- [ ] Soumettre en review interne → test fermé → production
- [ ] **Déclaration des permissions :** caméra, géolocalisation, notifications, stockage

#### Apple App Store (iOS)

- [ ] Compte Apple Developer (99$/an)
- [ ] Préparer les assets :
  - Icône (1024x1024)
  - Screenshots par device (iPhone 6.7", 6.5", 5.5" minimum)
  - Description + keywords + catégorie (Santé et remise en forme)
  - Politique de confidentialité (URL)
  - App Privacy Labels (déclaration des données collectées)
- [ ] Provisioning profiles + certificates
- [ ] Build IPA signé
- [ ] Soumettre via App Store Connect
- [ ] **⚠️ Review Apple** — Prévoir 1-2 semaines. Justifier l'accès à la caméra, au GPS et aux données de santé. Préparer un compte de test pour les reviewers.

#### PWA (Web — `apps/mobile`)

- [ ] Configurer le `manifest.json` dans `apps/mobile` :
  - Nom : "LivraSanté"
  - Icônes multiples tailles
  - Theme color : #1B7A4A (✅ déjà défini dans `src/theme/variables.scss`)
  - Start URL : /
  - Display : standalone
- [ ] Service Worker pour le cache offline (Workbox via Angular PWA)
- [ ] Déployer sur `app.livrasante.fr`
- [ ] Tester l'installation PWA sur Chrome et Safari
- [ ] Note : la PWA donne accès aux deux rôles (Client + Livreur) via l'écran d'accueil

---

### 6.6 — Monitoring & Observabilité

- [ ] **Monitoring applicatif :**
  - Sentry (error tracking — plan gratuit suffisant pour le MVP)
  - Intégrer `@sentry/nestjs` côté backend
  - Intégrer `@sentry/angular` côté frontend
  - Alertes email sur les erreurs critiques

- [ ] **Monitoring infrastructure :**
  - Uptime monitoring (UptimeRobot — gratuit, ou Better Uptime)
  - Alertes si le site est down (SMS ou email)
  - Monitoring CPU/RAM/disque du VPS (Netdata ou Node Exporter + Grafana)

- [ ] **Logs :**
  - ✅ Logs structurés JSON (Pino) déjà configurés via `nestjs-pino`
  - Rotation des logs (logrotate ou Docker log driver)
  - Logs accessibles via `docker logs api`

- [ ] **Health checks :**
  - ✅ `GET /health` déjà implémenté avec `@Public()` — étendre pour vérifier connexion DB + Redis
  - ✅ Healthcheck Docker déjà dans le `Dockerfile.api`
  - Utilisé par le CI/CD pour le déploiement et par le monitoring

---

### 6.7 — Sécurité pré-production

- [ ] **Checklist sécurité :**
  - [ ] Variables d'environnement : aucun secret dans le code (vérifier git history)
  - [ ] HTTPS partout (redirect HTTP → HTTPS)
  - [ ] Headers de sécurité Nginx (HSTS, CSP, X-Content-Type-Options, X-Frame-Options)
  - [x] Rate limiting sur l'API — ✅ ThrottlerGuard global déjà en place (`@nestjs/throttler`)
  - [ ] CORS configuré strictement (domaines autorisés uniquement)
  - [x] Input validation — ✅ `class-validator` + `class-transformer` + `ValidationPipe` global déjà en place
  - [x] SQL injection — ✅ protégé par Prisma 7 (parameterized queries)
  - [x] XSS — ✅ protégé par Angular (sanitization par défaut)
  - [x] Fichiers uploadés — ✅ validation MIME type (JPEG, PNG, PDF) + taille max (5-10 MB) dans UploadService
  - [ ] JWT : expiration courte (gérée par Vizyo Auth, non configurable localement)
  - [ ] Mots de passe : gérés par Vizyo Auth (pas de stockage local)
  - [ ] Données de santé : chiffrées au repos et en transit

- [ ] **RGPD / Conformité :**
  - [ ] Politique de confidentialité rédigée et accessible
  - [ ] CGU rédigées
  - [ ] Consentement explicite pour les données de santé
  - [ ] Droit d'accès / suppression des données personnelles (endpoint ou process)
  - [ ] Mention de l'hébergeur HDS pour les données de santé

---

### 6.8 — Documentation

- [x] **README.md** du projet : ✅ Déjà rédigé (Phase 1) — setup, architecture, comptes test, commandes utiles
- [x] **Documentation API** : ✅ Swagger auto-généré déjà en place sur `/api/docs`
- [ ] **Guide de déploiement** : étapes pour déployer sur le VPS
- [ ] **Runbook** : procédures en cas de problème (rollback, restart, restore backup)
- [ ] **Guide livreur** : document PDF simple pour les livreurs (comment utiliser l'app)
- [ ] **Guide pharmacie** : document PDF pour les pharmacies partenaires

---

## ✅ Critères de validation (Definition of Done)

- [ ] Tests unitaires : > 80% backend, > 60% frontend
- [ ] Tests E2E : flows critiques couverts (inscription → commande → livraison)
- [ ] Beta test réalisé avec minimum 5 pharmacies et 10 livreurs à Toulouse
- [ ] Bugs critiques et majeurs corrigés
- [ ] App Android publiée sur le Google Play Store
- [ ] App iOS soumise à l'App Store (ou TestFlight)
- [ ] PWA (`apps/mobile`) déployée et installable sur `app.livrasante.fr`
- [ ] Dashboard pharmacie + admin (`apps/dashboard`) accessible sur `dashboard.livrasante.fr`
- [ ] Monitoring (Sentry + Uptime) en place et fonctionnel
- [ ] Sauvegardes automatiques PostgreSQL configurées
- [ ] Documentation à jour

---

## ⚠️ Points d'attention techniques

1. **Review Apple** — Apple est strict sur les apps santé. Préparer une justification claire de l'utilisation de la caméra (scan ordonnance), du GPS (suivi livraison) et des données de santé. Fournir un compte de test fonctionnel aux reviewers.
2. **Signature Android** — Le keystore de signature est CRITIQUE. Le perdre = impossibilité de mettre à jour l'app. Le sauvegarder dans un endroit sûr (pas dans le repo Git).
3. **Migration prod** — La première migration Prisma 7 en production (`prisma migrate deploy`) doit être testée sur une copie de la base de staging. Note : Prisma 7 utilise `prisma.config.ts` (pas `package.json prisma.seed`).
4. **Rollback** — Toujours garder la possibilité de revenir à la version N-1. Docker tags + backup DB avant migration.
5. **SSL** — Certbot doit être configuré avec renouvellement automatique (cron). Un certificat expiré = site inaccessible.
6. **WebSocket en prod** — Nginx doit être configuré pour le proxy WebSocket (`Upgrade` headers). Tester en conditions réelles.

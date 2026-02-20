# Phase 6 — Tests, Beta & Déploiement

> **Durée estimée :** 2-3 semaines
> **Priorité :** 🔴 Critique — Mise en production
> **Statut :** ⬜ Non commencé
> **Dépend de :** Phase 1 à 5 (tout le MVP est développé)

---

## 🎯 Objectifs

Stabiliser l'application avec une couverture de tests solide, effectuer un beta-test en conditions réelles à Toulouse (5-10 pharmacies), corriger les bugs, puis déployer sur les stores (Android/iOS) et en production web. Mettre en place le monitoring et la maintenance.

---

## 📋 Tâches détaillées

### 6.1 — Tests automatisés

#### Tests unitaires (Vitest)

- [ ] **Backend `apps/api` (NestJS)** — Couverture cible : > 80%
  - Services : AuthService, OrdersService, PaymentsService, DriversService
  - Guards : JwtAuthGuard, RolesGuard
  - Pipes de validation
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

- [ ] **API (Supertest + Prisma)** — Base de test séparée
  - Flow complet d'inscription client → commande → paiement → livraison
  - Flow inscription pharmacie → validation admin → réception commande
  - Flow inscription livreur → validation KYC → mission
  - Authentification : login, refresh, logout, permissions
  - Upload de fichiers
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
  ```yaml
  services:
    api:
      build: ./apps/api
      restart: always
      environment:
        NODE_ENV: production
      depends_on: [postgres, redis]

    postgres:
      image: postgres:16-alpine
      restart: always
      volumes: [pgdata:/var/lib/postgresql/data]

    redis:
      image: redis:7-alpine
      restart: always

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

- [ ] **GitHub Actions — Workflow de déploiement :**
  ```
  push sur main → CI (lint, test, build) → Deploy sur VPS (SSH + Docker)
  ```
  - Build des images Docker
  - Push vers GitHub Container Registry (ou Docker Hub)
  - SSH sur le VPS : pull images + docker-compose up
  - Migration Prisma automatique
  - Health check post-déploiement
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
  - Theme color : #1B7A4A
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
  - Logs structurés JSON (Pino) côté backend
  - Rotation des logs (logrotate ou Docker log driver)
  - Logs accessibles via `docker logs api`

- [ ] **Health checks :**
  - `GET /health` → statut API + connexion DB + connexion Redis
  - Utilisé par le CI/CD pour le déploiement et par le monitoring

---

### 6.7 — Sécurité pré-production

- [ ] **Checklist sécurité :**
  - [ ] Variables d'environnement : aucun secret dans le code (vérifier git history)
  - [ ] HTTPS partout (redirect HTTP → HTTPS)
  - [ ] Headers de sécurité Nginx (HSTS, CSP, X-Content-Type-Options, X-Frame-Options)
  - [ ] Rate limiting sur l'API (global + par endpoint sensible)
  - [ ] CORS configuré strictement (domaines autorisés uniquement)
  - [ ] Input validation sur TOUS les endpoints (class-validator)
  - [ ] SQL injection : protégé par Prisma (parameterized queries)
  - [ ] XSS : protégé par Angular (sanitization par défaut)
  - [ ] Fichiers uploadés : validation MIME type + taille max
  - [ ] JWT : expiration courte (15min access + 30j refresh) et rotation
  - [ ] Mots de passe : bcrypt avec salt 12
  - [ ] Données de santé : chiffrées au repos et en transit

- [ ] **RGPD / Conformité :**
  - [ ] Politique de confidentialité rédigée et accessible
  - [ ] CGU rédigées
  - [ ] Consentement explicite pour les données de santé
  - [ ] Droit d'accès / suppression des données personnelles (endpoint ou process)
  - [ ] Mention de l'hébergeur HDS pour les données de santé

---

### 6.8 — Documentation

- [ ] **README.md** du projet : setup, architecture, commandes utiles
- [ ] **Documentation API** : Swagger auto-généré + exemples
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
3. **Migration prod** — La première migration Prisma en production doit être testée sur une copie de la base de staging avant.
4. **Rollback** — Toujours garder la possibilité de revenir à la version N-1. Docker tags + backup DB avant migration.
5. **SSL** — Certbot doit être configuré avec renouvellement automatique (cron). Un certificat expiré = site inaccessible.
6. **WebSocket en prod** — Nginx doit être configuré pour le proxy WebSocket (`Upgrade` headers). Tester en conditions réelles.

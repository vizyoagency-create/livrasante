# Phase 3 — Dashboard : Module Pharmacie

> **Durée estimée :** 3-4 semaines
> **Priorité :** 🔴 Critique — Sans pharmacies, pas de service
> **Statut :** ✅ Terminé
> **Dépend de :** Phase 1 (Setup) ✅ + Phase 2 (Module Client) ✅
> **Application :** `apps/dashboard` (rôle PHARMACY)

---

## 📦 Acquis Phases 1-2 — Ce qui est déjà en place

> Ces éléments sont **déjà implémentés et fonctionnels**. Ne pas les recréer.

### Infrastructure (Phase 1)

| Composant | Détails |
|-----------|---------|
| **App Dashboard** | `apps/dashboard` — Angular 21 standalone (pas Ionic — Angular pur) |
| **Auth backend** | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me` — via Vizyo Auth |
| **Auth pattern** | Backend relaie vers Vizyo Auth. `RegisterDto` supporte `role: UserRole` pour distinguer PHARMACY/ADMIN/CLIENT |
| **Guard global** | `JwtAuthGuard` via `APP_GUARD` — toutes les routes API protégées sauf `@Public()` |
| **Decorators** | `@CurrentUser()` → `JwtPayload { sub, vizgoAuthId, email, role }`, `@CurrentUser('id')` → ID local |
| **Upload endpoints** | `POST /upload/document-kyc` (licence pharmacie), `POST /upload/product-image` (images catalogue) — MIME validation, signed URLs |
| **Prisma schema** | Modèles Pharmacy, Product, Order, OrderItem, Message, Payment, Review, DeviceToken — tous définis et migrés |
| **Swagger** | `http://localhost:3000/api/docs` |
| **API versioning** | Routes sous `/api/v1/*` (URI versioning, `defaultVersion: '1'`). Le frontend doit utiliser `apiUrl = .../api/v1` |
| **Vizyo Auth config** | `VIZYO_AUTH_APP_PUBLIC_ID` (prioritaire sur `APP_ID`), HMAC obligatoire, passwords 12+ chars |
| **Zone.js polyfill** | Requis dans `project.json` → `"polyfills": ["zone.js"]` pour les deux apps Angular |

### Backend implémenté (Phase 2)

| Module | Endpoints / Fonctionnalités |
|--------|---------------------------|
| **ClientsModule** | CRUD profil client, CRUD adresses — pattern utilisable pour le profil pharmacie |
| **PharmaciesModule** | `GET /pharmacies` (géoloc Haversine), `GET /pharmacies/:id`, `GET /pharmacies/:id/products` (filtres + pagination) |
| **OrdersModule** | Création commande, state machine (`STATUS_TRANSITIONS`), annulation, historique paginé, re-commande, review. `updateStatus()` émet WebSocket + push notification |
| **PaymentsModule** | `POST /payments/create-intent`, `POST /payments/confirm`, `POST /payments/webhook` (@Public, rawBody), `POST /payments/:orderId/refund`, `capture()` pour ordonnances. Stripe `capture_method: manual` pour ordonnances |
| **ChatModule** | `ChatGateway` (Socket.io, JWT auth handshake, rooms par orderId), `ChatService` (getMessages, sendMessage, markAsRead, verifyOrderAccess) |
| **NotificationsModule** | Firebase Admin SDK (graceful dev fallback), `POST /notifications/token`, `DELETE /notifications/token`, `sendPushNotification()`, `notifyOrderStatusChange()` (9 templates), `notifyNewMessage()` |
| **WebSocket Gateway** | Namespace `/ws`, events: `join-order`, `leave-order`, `order-status`, `driver-location`, `new-message` |

### Patterns et conventions (Phase 2 — testés et validés)

| Pattern | Détails |
|---------|---------|
| **State machine** | `STATUS_TRANSITIONS` dans `OrdersService` : map d'états → transitions autorisées (CREATED→PENDING_PHARMACY→ACCEPTED→READY→DRIVER_ASSIGNED→PICKED_UP→IN_DELIVERY→DELIVERED). Toujours utiliser `updateStatus()` pour changer le statut. Émet WebSocket + push notification automatiquement |
| **Haversine** | Fonction `haversineDistance()` dans `OrdersService` pour calcul de distance pharmacie ↔ adresse |
| **Frais livraison** | Base 7.99€ < 3km, +1€/km au-delà. Commission plateforme 5% |
| **rawBody** | Activé dans `main.ts` pour le webhook Stripe (`rawBody: true` dans `NestFactory.create`) |
| **Chat access** | `ChatService.verifyOrderAccess()` vérifie que l'utilisateur est client, pharmacie ou livreur de la commande |
| **Chat dedup** | Le frontend vérifie `alreadyExists` par `msg.id` avant insertion pour éviter les doublons HTTP/WebSocket |
| **Stripe** | `stripe@20.3.1`, Payment Element (pas Card Element), `capture_method: manual` pour ordonnances, webhook avec `@Public()` + signature |
| **Firebase push** | `firebase-admin@13.6.1`, graceful fallback en dev (console.log si `FIREBASE_PRIVATE_KEY` vide), 9 templates de notification par statut |
| **Tab navigation** | Pattern `IonTabs` avec `ViewWillEnter` pour rafraîchir les données au retour sur un onglet (Ionic cache les tab pages) |
| **DeviceToken** | Modèle Prisma pour stocker les FCM tokens par utilisateur (`POST /notifications/token`, `DELETE /notifications/token`) |
| **PATCH :id/status** | Endpoint de simulation de changement de statut en dev (utile pour tester le flow complet côté pharmacie) |
| **@Roles() + RolesGuard** | `@Roles('PHARMACY')` decorator + `RolesGuard` global via `APP_GUARD`. Protège les routes par rôle côté backend |
| **GET /pharmacies/me** | Profil pharmacie complet (inclut `isValidated`, user email/displayName). Protégé par `@Roles('PHARMACY')` |
| **PATCH /pharmacies/me** | Mise à jour profil pharmacie (name, address, city, postalCode, lat, lng, phone, openingHours, isOnline, licenceUrl) |
| **RegisterDto pharmacy** | `POST /auth/register` avec `role: PHARMACY` crée automatiquement le record Pharmacy dans la DB. Champs : pharmacyName, siret, pharmacyAddress, pharmacyCity, pharmacyPostalCode, lat, lng, licenceUrl, openingHours |
| **MeResponse enrichi** | `GET /auth/me` retourne `pharmacyId` et `isValidated` pour les utilisateurs PHARMACY |
| **Documents de santé** | Carte Vitale (obligatoire tiers payant, juin 2025) et Mutuelle (optionnelle) uploadées pendant le parcours commande. Accessibles via `client.carteVitaleUrl` et `client.mutuelleUrl`. Endpoints existants : `POST /upload/carte-vitale`, `POST /upload/mutuelle`. Le dashboard pharmacie affiche ces documents dans le détail commande via `order.client.carteVitaleUrl` |
| **Wizard contexte panier** | Signal `startedFromCart` détecte si l'utilisateur arrive avec un panier pré-rempli. Affiche un résumé du panier + option ordonnance au lieu du sélecteur binaire |
| **Récapitulatif enrichi** | Le step récapitulatif du wizard affiche : type commande, ordonnance, pharmacie, adresse + distance, questionnaire santé, documents de santé (badges visuels), articles, totaux. Le dashboard pharmacie peut réutiliser cette structure pour le détail commande |

---

## 🎯 Objectifs

Développer le module pharmacie du dashboard web. L'application `apps/dashboard` regroupe les rôles Pharmacie et Admin (voir Phase 5) avec un login partagé et un routing par rôle. L'interface doit permettre de gérer les commandes entrantes, valider/refuser les ordonnances, gérer le catalogue de parapharmacie, communiquer avec les clients et suivre l'activité. L'UX doit être simple et rapide : le pharmacien est souvent pressé.

---

## 📋 Tâches détaillées

### 3.1 — Architecture & Layout

- [x] Dashboard Angular standalone dans `apps/dashboard` (pas Ionic — interface desktop/tablette)
- [x] Layout partagé avec le module Admin (sidebar + header + zone principale) :
  - **Sidebar** : liens dynamiques selon le rôle (PHARMACY ou ADMIN)
  - **Header** : nom pharmacie/admin, notifications, profil
  - **Zone principale** : contenu de la page courante
- [x] Routing (rôle PHARMACY, lazy-loaded — le code admin n'est jamais chargé) :
  ```
  /auth/login                → Connexion (partagé pharmacie + admin)
  /auth/register             → Inscription pharmacie uniquement
  /pharmacy/dashboard        → Vue d'ensemble (commandes du jour)
  /pharmacy/orders           → Liste des commandes
  /pharmacy/orders/:id       → Détail commande
  /pharmacy/catalog          → Gestion catalogue produits
  /pharmacy/catalog/new      → Ajouter un produit
  /pharmacy/catalog/:id      → Modifier un produit
  /pharmacy/stats            → Statistiques
  /pharmacy/settings         → Paramètres pharmacie
  /pharmacy/chat/:orderId    → Chat client
  ```
- [x] Guard d'authentification (rôle `PHARMACY` + pharmacie validée)
- [x] Design responsive (desktop + tablette)
- [x] UI avec Tailwind CSS ou Angular Material

---

### 3.2 — Inscription & Onboarding pharmacie (via Vizyo Auth)

> L'inscription utilise **Vizyo Auth** pour la gestion des credentials. Les données pharmacie sont stockées localement.

- [x] **Page Register Pharmacie**
  - Formulaire multi-étapes :
    - Étape 1 : Email + mot de passe + displayName (via Vizyo Auth)
    - Étape 2 : Infos pharmacie (nom, adresse, SIRET, téléphone)
    - Étape 3 : Upload documents (licence d'exploitation)
    - Étape 4 : Horaires d'ouverture (éditeur par jour + option garde)
  - Géocodage automatique de l'adresse (lat/lng)
  - Validation SIRET (format + vérification API INSEE si possible)
  - Message post-inscription : "Votre demande est en cours de vérification par notre équipe"

- [x] **Page d'attente de validation**
  - Affichée tant que `isValidated === false`
  - Message explicatif + contact support
  - Vérification périodique du statut (polling ou WebSocket)

**API endpoints :**
```
POST /auth/register       → ✅ Déjà implémenté — { email, password, displayName, role: 'PHARMACY', firstName?, lastName?, phone? }
POST /auth/login          → ✅ Déjà implémenté — { email, password } → { accessToken, refreshToken, expiresIn }
GET  /auth/me             → ✅ Déjà implémenté — Profil fusionné (Vizyo Auth + données locales : rôle, statut, etc.)
GET  /pharmacies/me       → ✅ Profil pharmacie (inclut isValidated)
PATCH /pharmacies/me      → ✅ Mise à jour profil
POST /upload/document-kyc → ✅ Déjà implémenté (UploadModule)
```

---

### 3.3 — Gestion des commandes

C'est le cœur du dashboard. Le pharmacien doit pouvoir traiter les commandes rapidement.

- [x] **Vue d'ensemble / Dashboard Home** (`/dashboard`)
  - Compteurs en temps réel :
    - 🔴 Nouvelles commandes en attente
    - 🟡 Commandes en préparation
    - 🟢 Commandes prêtes (en attente livreur)
    - 📦 Commandes livrées aujourd'hui
  - Liste des commandes du jour, triées par urgence
  - **Notification sonore** pour chaque nouvelle commande
  - Actualisation temps réel via Socket.io

- [x] **Liste des commandes** (`/dashboard/orders`)
  - Tableau avec colonnes : N° commande, Client, Date/Heure, Type (ordonnance/parapharmacie), Montant, Statut
  - Filtres : statut, date, type de commande
  - Recherche par nom client ou numéro de commande
  - Pagination
  - Badge coloré pour le statut
  - Tri par colonne

- [x] **Détail commande** (`/dashboard/orders/:id`)
  - **Section ordonnance** (si applicable) :
    - Affichage de l'ordonnance (image/PDF viewer)
    - Données du questionnaire de santé du patient
    - Carte vitale et mutuelle du patient
    - Bouton "Valider l'ordonnance" / "Refuser l'ordonnance" (avec motif obligatoire)
    - Possibilité de refuser l'ordonnance seule en gardant les produits OTC
  - **Section produits** :
    - Liste des produits commandés (nom, quantité, prix)
    - Possibilité de modifier le prix (ajustement pharmacien)
    - Possibilité de marquer un produit "indisponible" → notification client
  - **Section prix final** :
    - Sous-total produits
    - Prix des médicaments sur ordonnance (saisi par le pharmacien)
    - Total général
    - Bouton "Confirmer le prix et préparer la commande"
  - **Section livraison** :
    - Adresse du client avec distance
    - Bouton "Colis prêt" → passe au statut `READY` → recherche livreur
  - **Section chat** :
    - Chat intégré avec le client (embed du composant chat)
  - **Timeline** :
    - Historique des changements de statut avec timestamps

- [x] **Workflow de traitement d'une commande :**
  ```
  PENDING_PHARMACY (notification reçue)
       ↓
  Pharmacien examine l'ordonnance + produits
       ↓
  ┌─ ACCEPTED (valide) ──── Saisie prix médicaments ──── Préparation colis
  │                                                            ↓
  │                                                     READY (colis prêt)
  │
  └─ REFUSED (refuse) ──── Motif obligatoire ──── Client notifié
  ```

**API endpoints :** ✅ Tous implémentés
```
GET    /pharmacies/me/orders?status=x&page=1  → ✅ Liste commandes (filtres statut, date)
GET    /pharmacies/me/orders/:id              → ✅ Détail commande (client, items, messages, payment)
PATCH  /pharmacies/me/orders/:id/accept       → ✅ Accepter la commande
PATCH  /pharmacies/me/orders/:id/refuse       → ✅ { reason } Refuser (motif obligatoire)
PATCH  /pharmacies/me/orders/:id/set-price    → ✅ { items: [{ id, unitPrice }] } Prix ordonnance
PATCH  /pharmacies/me/orders/:id/ready        → ✅ Colis prêt
GET    /pharmacies/me/orders/stats            → ✅ Compteurs temps réel (pending, accepted, ready, deliveredToday)
```

**Points d'attention :**
- La notification sonore doit être désactivable dans les paramètres
- L'ordonnance est confidentielle : affichage sécurisé, pas de téléchargement
- Le refus d'ordonnance doit avoir un motif (traçabilité réglementaire)
- Le pharmacien peut modifier les prix des médicaments sur ordonnance (car le prix dépend de la pharmacie)

---

### 3.4 — Gestion du catalogue produits

- [x] **Page Catalogue** (`/dashboard/catalog`)
  - Tableau des produits : image, nom, catégorie, prix, stock (en stock / rupture)
  - Filtres par catégorie
  - Recherche par nom
  - Actions : modifier, basculer en/hors stock, supprimer
  - Import en masse (CSV) — optionnel MVP, mais utile

- [x] **Page Ajouter/Modifier produit** (`/dashboard/catalog/new` & `/dashboard/catalog/:id`)
  - Formulaire :
    - Nom du produit
    - Description
    - Catégorie (dropdown : Parapharmacie, Hygiène, Bébé, OTC, Beauté, Bien-être, Matériel médical)
    - Prix TTC
    - Image du produit (upload)
    - Statut en stock (toggle)
  - Validation des champs
  - Preview de l'image

**API endpoints :** ✅ Tous implémentés
```
GET    /pharmacies/me/products?category=x&page=1  → ✅ Liste produits
POST   /pharmacies/me/products                     → ✅ Ajouter un produit
GET    /pharmacies/me/products/:id                 → ✅ Détail produit
PATCH  /pharmacies/me/products/:id                 → ✅ Modifier
DELETE /pharmacies/me/products/:id                  → ✅ Supprimer (vérifie commandes actives)
PATCH  /pharmacies/me/products/:id/toggle-stock     → ✅ Basculer stock
GET    /pharmacies/me/products/categories           → ✅ Liste catégories
POST   /upload/product-image                        → ✅ Déjà implémenté (UploadModule)
```

---

### 3.5 — Chat pharmacien ↔ client

- [x] **Composant Chat** (intégré dans le détail commande + page dédiée)
  - Liste des messages avec horodatage
  - Envoi de message texte
  - Envoi de photo (ex: photo d'un produit alternatif)
  - Indicateur de messages non lus
  - Notification quand un nouveau message arrive (badge dans la sidebar)
  - Temps réel via Socket.io

---

### 3.6 — Statistiques

- [x] **Page Stats** (`/dashboard/stats`)
  - Période sélectionnable (jour, semaine, mois)
  - KPIs :
    - Nombre de commandes traitées
    - Chiffre d'affaires généré (produits parapharmacie)
    - Taux d'acceptation / refus
    - Temps moyen de traitement (réception → colis prêt)
    - Note moyenne des clients
  - Graphiques simples (barres CSS + barres de progression) :
    - Évolution du nombre de commandes par jour
    - Répartition par catégorie de produits

**API endpoint :** ✅ Implémenté
```
GET /pharmacies/me/stats?period=week → ✅ Statistiques agrégées (KPIs + charts)
```

---

### 3.7 — Paramètres

- [x] **Page Settings** (`/dashboard/settings`)
  - Modifier les informations de la pharmacie (nom, adresse, téléphone)
  - Modifier les horaires d'ouverture
  - Activer/désactiver le statut "En ligne" (accepte les commandes ou non)
  - Gérer les notifications (sons, email)
  - Modifier le mot de passe
  - Préférences d'affichage

---

### 3.8 — Backend API (endpoints Phase 3)

- [x] **PharmaciesModule** (extensions) — implémenté dans 3.3, 3.4, 3.6, 3.7
  - Profil pharmacie : lecture, mise à jour
  - Switch statut en ligne / hors ligne
  - Statistiques agrégées

- [x] **OrdersModule** (extensions côté pharmacie) — implémenté dans 3.3
  - State machine côté serveur :
    - `accept` : vérifie statut === PENDING_PHARMACY → passe à ACCEPTED
    - `refuse` : vérifie statut === PENDING_PHARMACY → passe à REFUSED + motif
    - `set-price` : vérifie statut === ACCEPTED → met à jour les prix
    - `ready` : vérifie statut === ACCEPTED → passe à READY
  - Validation stricte des transitions d'état (pas de saut)
  - Notification au client à chaque changement

- [x] **ProductsModule** (CRUD complet) — implémenté dans 3.4
  - Création, lecture, mise à jour, suppression
  - Filtrage par catégorie et statut stock
  - Pagination

- [x] **WebSocket Gateway** (extensions) — implémenté dans 3.3
  - Channel `pharmacy:${pharmacyId}:new-order` → nouvelle commande
  - Channel `pharmacy:${pharmacyId}:order-update` → changement statut
  - Notification sonore côté client sur nouveau message

---

## ✅ Critères de validation (Definition of Done)

- [ ] La pharmacie peut s'inscrire et attendre la validation admin
- [ ] La pharmacie reçoit une notification temps réel pour chaque nouvelle commande
- [ ] La pharmacie peut visualiser l'ordonnance et le questionnaire de santé
- [ ] La pharmacie peut accepter ou refuser une commande (avec motif)
- [ ] La pharmacie peut saisir le prix des médicaments sur ordonnance
- [ ] La pharmacie peut marquer un colis comme "prêt"
- [ ] Le catalogue produits est gérable (CRUD complet)
- [ ] Le chat avec le client fonctionne en temps réel
- [ ] Les statistiques de base s'affichent correctement
- [ ] Le dashboard est utilisable sur desktop et tablette

---

## ⚠️ Points d'attention techniques

1. **Notification sonore** — Utiliser l'API Web Audio ou un simple `<audio>` pour jouer un son à chaque nouvelle commande. Doit fonctionner même si l'onglet est en arrière-plan.
2. **Ordonnance sécurisée** — L'image de l'ordonnance ne doit jamais être téléchargeable. L'afficher via un `<img>` avec une signed URL courte durée. L'UploadService fournit déjà des signed URLs avec expiration de 300s pour les documents santé (ordonnance, carte-vitale, mutuelle) et 3600s pour les images produit.
3. **State machine** — Implémenter une vraie state machine côté backend pour les transitions de statut. Empêcher toute transition invalide (ex: DELIVERED → PENDING).
4. **Performance** — Le tableau des commandes doit rester performant avec pagination côté serveur. Ne pas charger toutes les commandes d'un coup.
5. **Responsive** — Le pharmacien peut utiliser une tablette derrière le comptoir. Tester sur iPad et tablettes Android.
6. **Composants Angular standalone** — Le dashboard n'utilise PAS Ionic. Utiliser Angular Material, Tailwind CSS ou CSS pur. Les composants sont standalone (pas de NgModules).
7. **Tests** — Vitest (pas Jest) avec `@analogjs/vitest-angular`.
8. **Auth frontend** — Même pattern que mobile : `AuthService` appelle le backend NestJS qui relaie vers Vizyo Auth. Le backend retourne `role` dans `GET /auth/me` → redirection vers `/pharmacy/` ou `/admin/` selon le rôle.

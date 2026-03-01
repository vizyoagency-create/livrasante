# Phase 5 — Dashboard : Module Admin

> **Durée estimée :** 2-3 semaines
> **Priorité :** 🟡 Important — Nécessaire pour opérer le service
> **Statut :** ⬜ Non commencé
> **Dépend de :** Phase 1 ✅ + Phase 2 ✅ + Phase 3 ✅ + Phase 4 ✅ (toutes les entités existent)
> **Application :** `apps/dashboard` (rôle ADMIN)

---

## 📦 Acquis Phases 1-2 — Ce qui est déjà en place

> Ces éléments sont **déjà implémentés et fonctionnels**. Ne pas les recréer.

### Infrastructure (Phase 1)

| Composant | Détails |
|-----------|---------|
| **App Dashboard** | `apps/dashboard` — Angular 21 standalone (partagé avec le module Pharmacie Phase 3) |
| **Auth backend** | Login partagé via Vizyo Auth. `GET /auth/me` retourne `role: 'ADMIN'` → redirection côté frontend |
| **Guard global** | `JwtAuthGuard` via `APP_GUARD` — toutes les routes API protégées. Ajouter `@Roles('ADMIN')` sur les endpoints admin |
| **Compte admin seed** | `admin@livrasante.fr` / `AdminAdmin123!` (vizgoAuthId: `vizyo_dev_admin`) |
| **Upload endpoints** | Tous les endpoints upload déjà en place (ordonnance, carte-vitale, mutuelle, document-kyc, product-image) — pour la visualisation admin |
| **Swagger** | `http://localhost:3000/api/docs` — référence complète des endpoints |
| **API versioning** | Routes sous `/api/v1/*`. Le dashboard doit utiliser `apiUrl = .../api/v1` |
| **Zone.js polyfill** | Configuré dans `project.json` → `"polyfills": ["zone.js"]` |
| **Vizyo Auth** | HMAC obligatoire, `APP_PUBLIC_ID` (prioritaire), passwords 12+ chars |

### Backend implémenté (Phase 2 — testé et validé)

| Module | Fonctionnalités admin-relevant |
|--------|-------------------------------|
| **Prisma schema** | Modèles User, Client, Address, Pharmacy, Driver, Product, Order, OrderItem, Message, Payment, Review, DeviceToken, Setting, AuditLog — tous définis et migrés |
| **OrdersModule** | State machine complète (`STATUS_TRANSITIONS` : CREATED→...→DELIVERED/CANCELLED/REFUSED), `updateStatus()` émet WebSocket + push auto, création, annulation, historique paginé, re-commande, review. `PATCH :id/status` pour simulation en dev |
| **PaymentsModule** | Stripe (`stripe@20.3.1`) : createPaymentIntent, confirmPayment, webhook (`@Public()`, rawBody, signature), refund, capture (`capture_method: manual` pour ordonnances). Le refund sera utilisable par l'admin |
| **NotificationsModule** | Firebase Admin SDK (`firebase-admin@13.6.1`), graceful fallback dev (console.log si `FIREBASE_PRIVATE_KEY` vide), FCM tokens CRUD (`DeviceToken`), push templates (9 statuts + new_message) |
| **ChatModule** | `ChatGateway` (Socket.io `/ws`, JWT auth handshake, rooms par orderId), messages CRUD, markAsRead, `verifyOrderAccess()` (client, pharmacie, livreur). Lecture seule à étendre pour l'admin |
| **ClientsModule** | CRUD profil, CRUD adresses — consultable par l'admin |
| **PharmaciesModule** | Liste géolocalisée (Haversine), détail, catalogue filtré + paginé — consultable et modifiable par l'admin |

### Patterns validés (Phase 2)

| Pattern | Détails |
|---------|---------|
| **State machine** | `STATUS_TRANSITIONS` map dans `OrdersService`. Transitions validées en test : CREATED→PENDING_PHARMACY→ACCEPTED→READY→DRIVER_ASSIGNED→PICKED_UP→IN_DELIVERY→DELIVERED. Transitions invalides rejetées (400) |
| **Stripe flow** | Payment Element, cartes test : `4242...4242` (succès), `4000...0002` (refus), `4000...3155` (3DS). Webhook vérifié avec rawBody |
| **WebSocket** | Namespace `/ws`, events : `join-order`, `leave-order`, `order-status`, `driver-location`, `new-message`. Authentification JWT dans le handshake |
| **Documents de santé** | Carte Vitale (obligatoire tiers payant, juin 2025) et Mutuelle (optionnelle). Stockés au niveau Client (`carteVitaleUrl`, `mutuelleUrl`). Endpoints : `POST /upload/carte-vitale`, `POST /upload/mutuelle`. L'admin peut consulter ces documents via `client.carteVitaleUrl` |

### Dashboard implémenté (Phase 3 — module Pharmacie, réutilisable pour Admin)

| Composant | Détails |
|-----------|---------|
| **Layout partagé** | Sidebar dynamique par rôle + header (nom utilisateur, déconnexion) + zone principale. Le routing admin (`/admin/*`) est lazy-loaded séparément du routing pharmacie (`/pharmacy/*`) |
| **AuthService dashboard** | Login, register, logout, refresh, getMe, initAuth, role-based redirect (`PHARMACY → /pharmacy/dashboard`, `ADMIN → /admin/dashboard`). Stockage tokens dans localStorage |
| **WebSocketService dashboard** | Socket.io client, joinPharmacy/leavePharmacy, on/off events, auto-reconnect |
| **Tailwind CSS v4** | `.postcssrc.json` (pas `postcss.config.js`), `@source "./app/**/*.ts"` pour scanner les templates inline Angular, `@theme` pour palette custom `primary-*`. Styles custom dans `@layer base` pour ne pas écraser les utilitaires |
| **PharmacyOrdersService** | HTTP wrapper : getOrders, getOrderDetail, acceptOrder, refuseOrder, setPrice, markReady, getStats. Pattern réutilisable pour un AdminOrdersService |
| **PharmacyCatalogService** | CRUD produits : getProducts, createProduct, updateProduct, deleteProduct, toggleStock, uploadImage |
| **PharmacyChatService** | getMessages, sendMessage, markAsRead |
| **PharmacyStatsService** | getStats(period) — KPIs + chart data |
| **Inscription pharmacie** | Wizard multi-étapes (credentials → infos → documents → horaires) + page d'attente validation |
| **Auth upsert** | `createWithRole` fait un upsert par email (gère les comptes seed avec vizgoAuthId fictif). `register` skip la création de records Pharmacy/Client si ils existent déjà |

### Backend implémenté (Phase 4 — Module Livreur, testé E2E)

| Module | Fonctionnalités admin-relevant |
|--------|-------------------------------|
| **DriversModule** | CRUD profil livreur, toggle disponibilité (`isAvailable`), position GPS (`currentLat/Lng`), historique commandes paginé (filtres période/statut), gains agrégés (jour/semaine/mois + daily breakdown), profil avec note moyenne. Commission livreur : `DRIVER_COMMISSION_RATE = 0.8` (80%) appliquée côté backend |
| **DriverAssignmentService** | Algorithme d'assignation : Haversine distance, rayon 5km, tri par distance, timeout 60s, retry 2min, max 15min. State machine : READY → cherche livreur → DRIVER_ASSIGNED. Gestion refus/timeout → livreur suivant |
| **Upload endpoints livreur** | `POST /upload/driver-id` (pièce d'identité), `POST /upload/driver-kbis` (Kbis), `POST /upload/driver-vehicle` (photo véhicule) — MIME validation, signed URLs |
| **WebSocket driver events** | `join-driver` / `leave-driver` (personal room `driver:{userId}`), `driver:location-update`, `driver:new-mission`, `driver:mission-response`, `driver:mission-timeout`, `ws:authenticated` (post-auth room join, évite race condition) |
| **Mobile — Module Livreur** | 4 onglets (Accueil, Historique, Gains, Profil), inscription KYC multi-étapes, page pending (polling 30s), mission modal (timer 60s, vibration, son), flow livraison 6 étapes (GPS deep link, pickup, delivery, confirmation photo), affichage breakdown frais livraison vs commission |

---

## 🎯 Objectifs

Développer le module admin du dashboard web `apps/dashboard` (partagé avec le module Pharmacie — voir Phase 3). Le login est commun, le routing redirige vers `/admin/` après authentification si le rôle est `ADMIN`. Le layout (sidebar + header + zone principale) est partagé mais les liens de la sidebar changent selon le rôle. Ce module couvre : validation des pharmacies et livreurs, suivi des commandes, gestion des litiges, paramétrage des tarifs et visualisation des KPIs.

---

## 📋 Tâches détaillées

### 5.1 — Architecture & Layout

- [x] Module admin dans `apps/dashboard` (même codebase que le module Pharmacie — Phase 3)
- [x] Layout partagé avec le module Pharmacie (sidebar + header + zone principale)
- [x] Login partagé : après authentification, l'API retourne le `role` dans le JWT → redirection vers `/admin/dashboard`
- [x] Routing (rôle ADMIN, lazy-loaded — le code pharmacie n'est jamais chargé) :
  ```
  /auth/login                    → Connexion (partagé pharmacie + admin)
  /admin/dashboard               → Vue d'ensemble (KPIs)
  /admin/pharmacies              → Liste pharmacies
  /admin/pharmacies/:id          → Détail pharmacie
  /admin/drivers                 → Liste livreurs
  /admin/drivers/:id             → Détail livreur
  /admin/clients                 → Liste clients
  /admin/clients/:id             → Détail client
  /admin/orders                  → Liste commandes
  /admin/orders/:id              → Détail commande
  /admin/payments                → Vue paiements
  /admin/settings                → Paramètres globaux
  ```
- [x] Guard : rôle `ADMIN` exclusivement
- [x] Design responsive (desktop + tablette)

---

### 5.2 — Dashboard principal (KPIs)

- [ ] **Page Overview** (`/admin`)
  - **Compteurs temps réel :**
    - Pharmacies actives / en attente de validation
    - Livreurs actifs / en attente de validation
    - Clients inscrits
    - Commandes du jour (en cours / livrées / annulées)
  - **KPIs financiers :**
    - CA du jour / semaine / mois
    - Commissions plateforme perçues
    - Volume de paiements traités
  - **KPIs opérationnels :**
    - Temps moyen de livraison
    - Taux d'acceptation pharmacie
    - Taux de complétion livraisons
    - Note moyenne livreurs
  - **Graphiques (Chart.js) :**
    - Évolution commandes par jour (30 derniers jours)
    - Répartition commandes par statut
    - Top 5 pharmacies par volume

**API endpoint :**
```
GET /admin/dashboard → { pharmacies, drivers, clients, orders, revenue, kpis }
```

---

### 5.3 — Gestion des pharmacies

- [ ] **Liste** (`/admin/pharmacies`)
  - Tableau : nom, ville, SIRET, statut (validée/en attente/bloquée), date inscription, nb commandes
  - Filtres : statut, ville — Recherche : nom ou SIRET
  - Actions rapides : valider, bloquer

- [ ] **Détail** (`/admin/pharmacies/:id`)
  - Infos complètes + documents soumis (licence) avec viewer
  - Historique commandes + statistiques (CA, taux d'acceptation)
  - Actions : ✅ Valider / ❌ Refuser (+ motif) / 🚫 Bloquer / 🔓 Débloquer

**API endpoints :**
```
GET   /admin/pharmacies?status=x&city=x&page=1
GET   /admin/pharmacies/:id
PATCH /admin/pharmacies/:id/validate
PATCH /admin/pharmacies/:id/reject    → { reason }
PATCH /admin/pharmacies/:id/block
PATCH /admin/pharmacies/:id/unblock
```

---

### 5.4 — Gestion des livreurs

- [ ] **Liste** (`/admin/drivers`)
  - Tableau : nom, véhicule, statut, note moyenne, nb courses
  - Filtres : statut, véhicule — Recherche : nom

- [ ] **Détail** (`/admin/drivers/:id`)
  - Infos personnelles + documents KYC avec viewer :
    - Pièce d'identité (vérifier validité)
    - Kbis (vérifier date < 3 mois)
    - RIB (vérifier cohérence)
  - Historique livraisons + stats + avis clients
  - Actions : ✅ Valider KYC / ❌ Refuser document (+ motif) / 🚫 Bloquer / 🔓 Débloquer
  - **Alertes automatiques :** Kbis expiré, note < 3/5, plaintes récurrentes

**API endpoints :**
```
GET   /admin/drivers?status=x&page=1
GET   /admin/drivers/:id
PATCH /admin/drivers/:id/validate
PATCH /admin/drivers/:id/reject    → { reason, document }
PATCH /admin/drivers/:id/block
PATCH /admin/drivers/:id/unblock
```

---

### 5.5 — Gestion des clients

- [ ] **Liste** (`/admin/clients`) — Tableau, recherche par nom/email/téléphone
- [ ] **Détail** (`/admin/clients/:id`) — Infos, adresses, historique commandes
- [ ] Actions : bloquer / débloquer

```
GET   /admin/clients?page=1&search=x
GET   /admin/clients/:id
PATCH /admin/clients/:id/block
PATCH /admin/clients/:id/unblock
```

---

### 5.6 — Suivi des commandes

- [ ] **Liste** (`/admin/orders`)
  - Tableau : N°, client, pharmacie, livreur, statut, montant, date
  - Filtres : statut, dates, pharmacie, livreur
  - Vue "en cours" par défaut — Export CSV (optionnel)

- [ ] **Détail** (`/admin/orders/:id`)
  - Toutes les infos + timeline complète des statuts
  - Paiement détaillé + chat entre les parties (lecture seule)
  - Actions admin :
    - Forcer un changement de statut
    - Annuler + remboursement
    - Réassigner un livreur
    - Ajouter une note interne

```
GET   /admin/orders?status=x&from=x&to=x&page=1
GET   /admin/orders/:id
PATCH /admin/orders/:id/force-status  → { status, reason }
PATCH /admin/orders/:id/reassign      → { driverId }
POST  /admin/orders/:id/refund
POST  /admin/orders/:id/notes         → { content }
```

---

### 5.7 — Vue paiements

- [ ] **Page Payments** (`/admin/payments`)
  - Résumé financier : total encaissé, commissions, payouts
  - Liste des paiements avec statut
  - Liste des payouts livreurs
  - Filtres par période et statut

```
GET /admin/payments?period=month&page=1
GET /admin/payments/summary
```

---

### 5.8 — Paramètres globaux

- [ ] **Page Settings** (`/admin/settings`)
  - **Tarification :**
    - Frais livraison base : 7,99€ | Par km supplémentaire : 1€ | Rayon inclus : 3 km
    - Tarif nuit : 9,99€ | Horaires nuit : 20h-7h
    - Commission parapharmacie : 15% | Commission plateforme : 20%
  - **Zones de service :** villes actives, rayon par ville
  - **Assignation livreurs :** rayon recherche (5 km), timeout (60s), nb retry (5)
  - **Notifications :** templates push par événement

```
GET   /admin/settings
PATCH /admin/settings
```

**Stocker en base (modèle `Settings` Prisma déjà défini — `key`/`value`), charger en cache Redis (Redis 7 déjà en place via Docker Compose), historiser les changements.**

---

### 5.9 — Backend AdminModule

- [x] Guard `@Roles('ADMIN')` sur l'ensemble du module
- [x] Dashboard stats avec requêtes SQL agrégées (pas de boucles JS)
- [x] Notifications aux utilisateurs lors des actions admin
- [x] **Audit log** : chaque action admin tracée (adminId, action, target, timestamp)

---

## ✅ Critères de validation (Definition of Done)

- [ ] Le dashboard affiche les KPIs en temps réel
- [ ] L'admin peut valider/refuser/bloquer pharmacies et livreurs
- [ ] L'admin peut voir et agir sur n'importe quelle commande
- [ ] Les paramètres de tarification sont modifiables
- [ ] Les notifications sont envoyées aux concernés
- [ ] Le dashboard est performant (pagination, pas de N+1)

---

## ⚠️ Points d'attention techniques

1. **Performance SQL** — Stats calculées via COUNT/SUM/AVG en SQL, pas en JS. Cache Redis si lourd.
2. **Audit log** — Toute action admin tracée (traçabilité réglementaire).
3. **Droits** — Tester explicitement que les endpoints admin sont inaccessibles aux autres rôles.
4. **Remboursement** — Gérer remboursement partiel et total via Stripe, cas limites inclus.
5. **Documents KYC** — Visualisation via signed URLs courte durée uniquement, pas de téléchargement. L'UploadService fournit `getSignedUrl(key, category)` avec expiration configurable (300s pour documents santé, 3600s pour images produit).
6. **Composants Angular standalone** — Pas d'IonicModule. Utiliser Angular Material ou Tailwind CSS. Même framework UI que la Phase 3 (Pharmacie).
7. **Tests** — Vitest (pas Jest) avec `@analogjs/vitest-angular`.
8. **Vizyo Auth admin** — Le `VizgoAuthService` expose déjà `getAppUsers()`, `getAppUser()`, `updateAppUserStatus()`, `removeAppUser()` pour la gestion admin des utilisateurs Vizyo Auth.

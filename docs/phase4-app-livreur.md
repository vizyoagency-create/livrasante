# Phase 4 — Application Mobile : Module Livreur

> **Durée estimée :** 3-4 semaines
> **Priorité :** 🔴 Critique — Sans livreurs, pas de livraison
> **Statut :** ✅ Terminé
> **Dépend de :** Phase 1 (Setup) ✅ + Phase 2 (Module Client) ✅
> **Application :** `apps/mobile` (rôle DRIVER)

---

## 📦 Acquis Phases 1-2 — Ce qui est déjà en place

> Ces éléments sont **déjà implémentés et fonctionnels**. Ne pas les recréer.

### Infrastructure (Phase 1)

| Composant | Détails |
|-----------|---------|
| **App Ionic/Capacitor** | `apps/mobile` — Ionic 8 + Angular 21 standalone + Capacitor 8, mode Material Design |
| **Page Welcome** | `/welcome` — boutons "Je suis client" / "Je suis livreur" déjà en place |
| **Capacitor plugins** | `@capacitor/camera`, `geolocation`, `push-notifications`, `keyboard`, `status-bar`, `splash-screen`, `preferences` |
| **Auth backend** | `POST /auth/register` (supporte `role: 'DRIVER'`), `POST /auth/login`, `GET /auth/me` (retourne le rôle) |
| **Upload endpoints** | `POST /upload/document-kyc` (pièce d'identité, Kbis) — MIME validation (JPEG, PNG, PDF), signed URLs |
| **Prisma schema** | Modèle Driver (`firstName`, `lastName`, `idDocUrl`, `kbisUrl`, `ribIban`, `vehicleType`, `isValidated`, `isAvailable`, `currentLat`, `currentLng`) + DeviceToken (FCM) |
| **Thème** | `src/theme/variables.scss` — primary `#1B7A4A`, secondary `#2563EB`, tertiary `#F59E0B` |
| **API versioning** | `environment.apiUrl = .../api/v1` — toutes les routes sont sous `/api/v1/*` |
| **Vizyo Auth** | HMAC obligatoire, `APP_PUBLIC_ID` (prioritaire), passwords 12+ chars |
| **Zone.js polyfill** | Configuré dans `project.json` → `"polyfills": ["zone.js"]` |
| **Port mobile** | `serve.options.port: 4201` (dashboard = 4200) |

### Services frontend réutilisables (Phase 2 — module client, testés et validés)

| Service | Détails |
|---------|---------|
| **AuthService** | Login, register, logout, refresh, getMe, initAuth, role-based redirect (`DRIVER → /driver/home`). Initialise automatiquement les push notifications après auth. Sync données Vizyo Auth ↔ base locale |
| **ApiService** | HTTP wrapper vers `environment.apiUrl` (GET, POST, PATCH, PUT, DELETE, upload) |
| **StorageService** | Wrapper `@capacitor/preferences` : tokens (clé `access_token`), user data, remember email |
| **authInterceptor** | Bearer token auto-inject, refresh sur 401 (`TOKEN_EXPIRED`), file d'attente des requêtes pendant le refresh, déconnexion sur `TOKEN_INVALID` |
| **WebSocketService** | Socket.io client (`/ws` namespace), auto-reconnect, RxJS subjects : `orderStatus$`, `driverLocation$`, `newMessage$`, join/leave rooms. Token envoyé dans le handshake auth |
| **PushNotificationService** | FCM token registration, deep linking (clic notif → navigate to order detail or chat) |
| **PaymentService** | Stripe Elements (`@stripe/stripe-js@8.8.0`), Payment Element (pas Card Element), createPaymentIntent, confirmPayment |
| **Guards** | `authGuard` (redirige si non connecté), `roleGuard` (vérifie le rôle), `guestGuard` (redirige si connecté — restaure session depuis tokens stockés) |
| **CartService** | Panier local avec persistance `@capacitor/preferences`, calcul sous-total, frais livraison (7.99€ < 3km), clear/addItem/removeItem |

### Patterns UX mobiles (Phase 2 — à réutiliser)

| Pattern | Détails |
|---------|---------|
| **Tab navigation** | `ClientTabsPage` avec `IonTabs` / `IonTabBar` / `IonTabButton` — barre d'onglets en bas. Pages de détail en plein écran (routes siblings, pas children des tabs) |
| **ionViewWillEnter** | Implémenter `ViewWillEnter` + `ionViewWillEnter()` pour recharger les données quand l'onglet redevient actif (Ionic cache les tab pages, `ngOnInit` ne se relance pas) |
| **Chat dedup** | Vérifier `alreadyExists` par `msg.id` avant d'ajouter un message reçu (race condition HTTP response vs WebSocket broadcast) |
| **Reorder via wizard** | Pré-remplir le panier + sélectionner la pharmacie + naviguer vers le wizard (pas de création directe de commande) |
| **Signals** | Utiliser Angular `signal()` pour l'état local des composants, pas de BehaviorSubject |
| **Documents de santé** | Carte Vitale (obligatoire tiers payant, juin 2025) et Mutuelle (optionnelle). Stockés au niveau Client (`carteVitaleUrl`, `mutuelleUrl`). Upload dans profil ou wizard commande. `DocumentUploadComponent` réutilisable |

### Backend implémenté (Phase 2)

| Module | Ce qui est utilisable pour le livreur |
|--------|--------------------------------------|
| **OrdersModule** | `updateStatus()` avec state machine complète (DRIVER_ASSIGNED → PICKED_UP → IN_DELIVERY → DELIVERED). Émet WebSocket + push notification auto |
| **ChatModule** | `ChatGateway` (JWT auth, rooms par orderId), `ChatService` (messages, markAsRead). `verifyOrderAccess()` supporte déjà le rôle DRIVER |
| **NotificationsModule** | `sendPushNotification()`, `notifyOrderStatusChange()`, `notifyNewMessage()`. FCM token CRUD |
| **PaymentsModule** | `refund()`, `capture()` — utilisables pour les payouts livreurs (à étendre avec Stripe Connect) |

---

## 🎯 Objectifs

Développer le module livreur de l'application mobile `apps/mobile` (partagée avec le module Client — voir Phase 2). L'écran d'accueil propose le choix "Je suis client" / "Je suis livreur", puis redirige vers le flux d'auth et l'interface adaptés au rôle. Ce module couvre : inscription avec vérification KYC, réception et acceptation de missions, navigation GPS vers la pharmacie puis vers le client, confirmation de livraison et suivi des gains. L'UX doit être optimisée pour une utilisation en mobilité (une main, conduite).

---

## 📋 Tâches détaillées

### 4.1 — Architecture & navigation ✅

- [x] Module livreur dans `apps/mobile` (Ionic/Angular/Capacitor, même codebase que le module client)
- [x] Routing (rôle DRIVER, lazy-loaded — le code client n'est jamais chargé) :
  ```
  /auth/driver/login     → Connexion livreur
  /auth/driver/register  → Inscription multi-étapes (KYC)
  /driver/pending        → En attente de validation KYC
  /driver/home           → Écran principal (toggle dispo + missions)
  /driver/mission/:id    → Détail mission en cours
  /driver/mission/:id/navigate → Navigation GPS active
  /driver/history        → Historique des livraisons
  /driver/earnings       → Suivi des gains
  /driver/profile        → Profil & documents
  /driver/chat/:orderId  → Chat avec le client
  ```
- [x] Guard : rôle `DRIVER` + `isValidated === true` (`driverValidatedGuard`)
- [x] Design optimisé gros boutons, peu de texte, utilisable en mouvement
- [x] `DriverTabsPage` avec 4 onglets (Accueil, Historique, Gains, Profil)
- [x] `DriverLoginPage` avec UX livreur (couleur secondary, dev credentials livreur)
- [x] Auth guard dynamique : `/driver/*` → `/auth/driver/login`
- [x] Welcome page : bouton "Je suis livreur" câblé vers `/auth/driver/login`

---

### 4.2 — Inscription & KYC (Know Your Customer) (via Vizyo Auth)

> L'inscription utilise **Vizyo Auth** pour la gestion des credentials. Les données KYC sont stockées localement.

- [x] **Page Register Livreur** — Formulaire multi-étapes :

  **Étape 1 — Identité (Vizyo Auth)**
  - Email + mot de passe + displayName (envoyés à Vizyo Auth)
  - Prénom + nom + téléphone (stockés localement)

  **Étape 2 — Documents**
  - Upload pièce d'identité (CNI, passeport, permis, titre de séjour)
    - Photo recto/verso via Capacitor Camera
  - Upload Kbis de moins de 3 mois (PDF ou photo)
  - Saisie du RIB/IBAN (pour le paiement des courses)

  **Étape 3 — Véhicule**
  - Type : Vélo / Scooter / Voiture
  - Optionnel : photo du véhicule

  **Étape 4 — Confirmation**
  - Récapitulatif des informations
  - Acceptation des CGU et de la charte du livreur
  - Soumission → "Votre dossier est en cours de vérification"

- [x] **Page Pending** (`/driver/pending`)
  - Affichée tant que `isValidated === false`
  - Statut des documents (en attente / validé / refusé)
  - Polling toutes les 30s pour vérifier le statut (GET /drivers/me)
  - Bouton "Vérifier le statut" pour check manuel
  - Redirection automatique vers `/driver/home` quand validé

**API endpoints :**
```
POST /auth/register         → ✅ Déjà implémenté — { email, password, displayName, role: 'DRIVER', firstName?, lastName?, phone? }
POST /auth/login            → ✅ Déjà implémenté — { email, password } → { accessToken, refreshToken, expiresIn }
GET  /auth/me               → ✅ Déjà implémenté — Profil fusionné (Vizyo Auth + données locales : rôle, statut)
GET  /drivers/me            → ✅ Implémenté (4.2) — Profil + statut validation
POST /upload/document-kyc   → ✅ Déjà implémenté (UploadModule) — Upload pièce d'identité
POST /upload/document-kyc   → ✅ Déjà implémenté (UploadModule) — Upload Kbis
PATCH /drivers/me           → ✅ Implémenté (4.2) — Mise à jour profil (documents, IBAN, véhicule)
```

---

### 4.3 — Écran principal & Toggle disponibilité ✅

- [x] **Page Home** (`/home`)
  - **Toggle "En ligne / Hors ligne"** (gros switch bien visible)
    - En ligne : le livreur reçoit des missions
    - Hors ligne : aucune mission reçue
  - Quand en ligne :
    - Envoi de la position GPS au serveur toutes les 15 secondes
    - Affichage d'un indicateur "En attente de mission..."
    - Statistiques rapides du jour (courses effectuées, gains du jour)
  - Quand une nouvelle mission arrive :
    - **Notification push** + **vibration** + **son**
    - **Modal de mission** avec :
      - Nom de la pharmacie + distance
      - Adresse du client + distance totale
      - Frais estimés pour le livreur
      - Bouton "Accepter" (gros, vert) / "Refuser" (petit, gris)
      - Timer : 60 secondes pour répondre (sinon mission renvoyée)

- [x] **Service DriverLocationService** (`@capacitor/geolocation` déjà installé)
  - Utilise `@capacitor/geolocation` en mode `watchPosition`
  - Envoie la position via Socket.io toutes les 15 secondes quand en ligne
  - Envoie la position toutes les 5 secondes pendant une livraison active
  - Gestion du mode arrière-plan → installer `@capacitor-community/background-geolocation` (pas inclus en Phase 1)
  - Économie de batterie : réduire la fréquence quand immobile

**API endpoints :**
```
PATCH /drivers/me/availability  → { isAvailable: true/false }
POST  /drivers/me/location      → { lat, lng } (ou via Socket.io)
```

**WebSocket events :**
```
driver:location-update   → { lat, lng }  (livreur → serveur)
driver:new-mission       → { orderId, pharmacyName, distance, fee }  (serveur → livreur)
driver:mission-timeout   → { orderId }  (serveur → livreur, timer expiré)
```

---

### 4.4 — Mission de livraison (flow complet) ✅

- [x] **Étape 1 — Mission acceptée** (`/mission/:id`)
  - Récapitulatif : pharmacie (nom, adresse), client (prénom, adresse)
  - Distance totale estimée
  - Frais de la course
  - Bouton "Naviguer vers la pharmacie" → ouvre la navigation

- [x] **Étape 2 — En route vers la pharmacie** (`/mission/:id/navigate`)
  - Navigation GPS intégrée :
    - Option 1 : ouvrir Google Maps / Apple Plans via deep link (plus fiable)
    - Option 2 : carte intégrée avec itinéraire (Google Directions API)
  - Bouton "Je suis arrivé à la pharmacie" (gros bouton en bas)

- [x] **Étape 3 — À la pharmacie**
  - Instruction : "Récupérez le colis scellé auprès du pharmacien"
  - Rappel : "Vérifiez que le colis est bien scellé et opaque"
  - Bouton "Colis récupéré" → statut passe à `PICKED_UP`

- [x] **Étape 4 — En route vers le client**
  - Navigation GPS vers l'adresse du client
  - Position GPS envoyée au serveur toutes les 5 secondes (suivi temps réel)
  - Bouton "Appeler le client" (si besoin)
  - Bouton "Contacter le client" (chat)

- [x] **Étape 5 — Livraison**
  - Instruction : "Remettez le colis au patient"
  - Confirmation de livraison :
    - **Photo de confirmation** (prise via Capacitor Camera) — optionnel
    - **Ou** signature digitale (canvas tactile)
    - **Ou** simple confirmation avec bouton "Livré" + code PIN client
  - Bouton "Confirmer la livraison" → statut passe à `DELIVERED`

- [x] **Étape 6 — Post-livraison**
  - Récapitulatif : montant gagné sur cette course
  - Retour automatique à l'écran principal

**State machine côté livreur :**
```
DRIVER_ASSIGNED → (accepté)
    ↓
PICKED_UP → (colis récupéré à la pharmacie)
    ↓
IN_DELIVERY → (en route vers client, GPS actif)
    ↓
DELIVERED → (confirmation de remise)
```

**API endpoints :**
```
PATCH /drivers/me/orders/:id/pickup   → Colis récupéré
PATCH /drivers/me/orders/:id/deliver  → { confirmationPhotoUrl?, signature? } Livré
GET   /drivers/me/orders/:id          → Détail mission
```

---

### 4.5 — Algorithme d'assignation des livreurs (Backend) ✅

- [x] **Logique d'assignation dans OrdersModule :**
  1. La commande passe au statut `READY` (pharmacie a préparé le colis)
  2. Le serveur cherche les livreurs disponibles :
     - `isAvailable === true`
     - `isValidated === true`
     - Dans un rayon de X km de la pharmacie (configurable, défaut 5 km)
     - Triés par distance (le plus proche d'abord)
  3. Envoie la mission au livreur le plus proche via Socket.io
  4. Timer de 60 secondes pour accepter
  5. Si refus ou timeout → passe au livreur suivant
  6. Si aucun livreur disponible → notification au client "Recherche de livreur en cours..."
  7. Retry toutes les 2 minutes pendant 15 minutes
  8. Si toujours personne → notification client + option d'annulation

**Points d'attention :**
- Calcul de distance avec la formule Haversine (rapide) ou PostGIS (précis)
- Éviter d'assigner un livreur déjà en mission (vérifier qu'il n'a pas de commande IN_DELIVERY)
- Gérer la concurrence (deux commandes simultanées pour le même livreur)

---

### 4.6 — Historique des livraisons ✅

- [x] **Page History** (`/history`)
  - Liste des livraisons effectuées, triées par date
  - Chaque entrée : date, pharmacie → client, montant gagné, durée
  - Filtres par période (jour, semaine, mois)
  - Total gagné sur la période sélectionnée
  - Infinite scroll pour la pagination

**API endpoint :**
```
GET /drivers/me/orders?status=DELIVERED&period=week&page=1&limit=20 → Historique
```

---

### 4.7 — Suivi des gains ✅

- [x] **Page Earnings** (`/earnings`)
  - **Gains du jour** : montant + nombre de courses
  - **Gains de la semaine** : montant + nombre de courses
  - **Gains du mois** : montant + nombre de courses
  - Graphique simple (bar chart CSS) : gains par jour sur les 7/30 derniers jours
  - Moyenne par course calculée sur le mois
  - ~~Détail des paiements~~ → reporté à Phase 6 (Stripe Connect payouts)

**API endpoints :**
```
GET /drivers/me/earnings?period=week     → Gains agrégés + daily breakdown
```

---

### 4.8 — Profil livreur ✅

- [x] **Page Profile** (`/profile`)
  - Informations personnelles (lecture seule)
  - Documents uploadés (statut : validé / en attente / manquant)
  - Type de véhicule affiché
  - Note moyenne reçue des clients (étoiles + nombre d'avis)
  - Date d'inscription
  - Bouton déconnexion

---

### 4.9 — Backend API (endpoints Phase 4) ✅

- [x] **DriversModule**
  - CRUD profil livreur
  - Toggle disponibilité
  - Mise à jour position GPS
  - Historique commandes (paginé, filtres période/statut)
  - Statistiques gains (jour/semaine/mois + daily breakdown)
  - Profil avec note moyenne

- [x] **OrdersModule** (extensions côté livreur)
  - Algorithme d'assignation des livreurs (DriverAssignmentService)
  - Accepter / refuser une mission
  - Pickup (colis récupéré)
  - Deliver (confirmation livraison)
  - Gestion du timeout (60s) + retry (2min) + max (15min)

- [ ] **PaymentsModule** (extensions Stripe Connect) → reporté à Phase 6
  - Création des comptes connectés Stripe pour chaque livreur
  - Calcul et exécution des payouts (après chaque livraison ou quotidien)
  - Le livreur reçoit : frais de livraison - commission plateforme

- [x] **WebSocket Gateway** (extensions)
  - `driver:location-update` — Position GPS du livreur
  - `driver:new-mission` — Notification de nouvelle mission
  - `driver:mission-response` — Accept/refuse via WebSocket
  - `driver:mission-timeout` — Timer expiré
  - Broadcast position livreur vers le client (pour le suivi)

---

## ✅ Critères de validation (Definition of Done)

- [x] Un livreur peut s'inscrire et soumettre ses documents KYC
- [x] Le livreur en attente de validation voit le statut de ses documents
- [x] Le livreur validé peut se mettre "en ligne" et recevoir des missions
- [x] La mission est proposée au livreur le plus proche de la pharmacie
- [x] Le livreur peut naviguer vers la pharmacie puis vers le client (GPS)
- [x] Le livreur peut confirmer le pickup et la livraison
- [x] La position du livreur est transmise en temps réel au client
- [x] L'historique des livraisons et les gains sont consultables
- [ ] L'app fonctionne en arrière-plan (GPS continu pendant une mission) → à tester sur device réel
- [x] L'app se build correctement pour Android (Capacitor build OK)

---

## ⚠️ Points d'attention techniques

1. **GPS en arrière-plan** — Capacitor Geolocation ne fonctionne pas en arrière-plan nativement. Utiliser `@capacitor-community/background-geolocation` pour maintenir le tracking GPS quand l'app est en arrière-plan. Tester la consommation batterie.
2. **Navigation** — Préférer l'ouverture de Google Maps / Waze via deep link plutôt qu'une carte intégrée. Plus fiable, pas de coût API, le livreur est habitué à son app GPS.
3. **Concurrence missions** — Deux commandes READY en même temps pour un même livreur : utiliser un lock Redis (Redis 7 déjà en place via Docker Compose) pour éviter les doubles assignations.
4. **Stripe Connect** — Chaque livreur doit avoir un compte Stripe Connect (type Express). L'onboarding Stripe se fait dans un WebView intégré. Les payouts peuvent être quotidiens ou instantanés (avec frais).
5. **Batterie** — Afficher un avertissement si le niveau de batterie est bas (< 20%) pendant une mission. Le GPS continu consomme beaucoup.
6. **Mode nuit** — Le livreur travaille potentiellement la nuit. Proposer un thème sombre par défaut. Le fichier `styles.scss` est préparé pour intégrer `@ionic/angular/css/palettes/dark.system.css` (ligne commentée).
7. **Composants Ionic standalone** — Utiliser les imports standalone Ionic (`import { IonButton, ... } from '@ionic/angular/standalone'`), pas le module `IonicModule`.
8. **Tests** — Vitest (pas Jest) avec `@analogjs/vitest-angular`.
9. **Storage local** — Utiliser `@capacitor/preferences` (déjà installé) pour stocker tokens, position, paramètres livreur. Pas de `localStorage` direct.

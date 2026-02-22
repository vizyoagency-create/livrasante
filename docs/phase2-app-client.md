# Phase 2 — Application Mobile : Module Client

> **Durée estimée :** 4-5 semaines
> **Priorité :** 🔴 Critique — Cœur de l'expérience utilisateur
> **Statut :** ✅ Terminé (code + build + tests manuels validés via `docs/test-flow-phase2.md` — 10 flows testés)
> **Dépend de :** Phase 1 (Setup) ✅ Terminée
> **Application :** `apps/mobile` (rôle CLIENT)

---

## 📦 Acquis Phase 1 — Ce qui est déjà en place

> Ces éléments sont **déjà implémentés et fonctionnels**. Ne pas les recréer.

| Composant | Détails |
|-----------|---------|
| **App Ionic/Capacitor** | `apps/mobile` — Ionic 8 + Angular 21 standalone + Capacitor 8, mode Material Design |
| **Routing** | `app.routes.ts` avec `PreloadAllModules`, `IonicRouteStrategy`, lazy loading |
| **Composant racine** | `app.ts` avec `IonApp` + `IonRouterOutlet` (pas de RouterModule) |
| **Providers** | `provideIonicAngular({ mode: 'md' })`, `provideHttpClient()`, `provideRouter()` |
| **Page Welcome** | `/welcome` — écran d'accueil avec boutons "Je suis client" / "Je suis livreur" |
| **Thème** | `src/theme/variables.scss` — primary `#1B7A4A`, secondary `#2563EB`, tertiary `#F59E0B` |
| **Styles globaux** | `src/styles.scss` — imports Ionic CSS core + safe-area + scrollbar masqué |
| **Capacitor plugins** | `@capacitor/camera`, `geolocation`, `push-notifications`, `keyboard`, `status-bar`, `splash-screen`, `preferences` |
| **Auth backend** | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me` |
| **Auth pattern** | Vizyo Auth externe — le frontend appelle le backend NestJS, qui relaie vers Vizyo Auth |
| **Guard global** | `JwtAuthGuard` via `APP_GUARD` — toutes les routes protégées sauf `@Public()` |
| **Upload endpoints** | `POST /upload/ordonnance`, `/upload/carte-vitale`, `/upload/mutuelle` — MIME validation (JPEG, PNG, PDF), signed URLs, nommage UUID |
| **Prisma schema** | Modèles User, Client, Address, Pharmacy, Driver, Order, OrderItem, Product, Message, Payment, Review — tous définis et migrés |
| **Swagger** | `http://localhost:3000/api/docs` — documentation auto-générée |

---

## 🎯 Objectifs

Développer le module client de l'application mobile : inscription, commande avec ou sans ordonnance, paiement, suivi en temps réel et chat. L'app `apps/mobile` regroupe les rôles Client et Livreur (voir Phase 4) avec un routing par rôle. Elle est fonctionnelle sur le web (PWA), Android et iOS depuis le même codebase Ionic/Angular/Capacitor.

---

## 📋 Tâches détaillées

### 2.1 — Architecture frontend & navigation

> **Déjà en place :** `app.routes.ts` avec `PreloadAllModules`, `IonicRouteStrategy`, `provideHttpClient()`. La page `/welcome` existe déjà.

- [x] Étendre le routing dans `app.routes.ts` (lazy-loaded, rôle CLIENT) :
  ```
  /welcome              → ✅ Déjà implémenté (choix du rôle)
  /auth/client/login    → Connexion client
  /auth/client/register → Inscription client
  /auth/forgot-password → Mot de passe oublié
  /client/home          → Accueil (pharmacies à proximité)
  /client/orders        → Historique commandes
  /client/profile       → Profil & paramètres
  /client/pharmacy/:id  → Fiche pharmacie + catalogue
  /client/order/new     → Nouvelle commande (multi-étapes)
  /client/order/:id     → Détail commande + suivi temps réel
  /client/chat/:orderId → Chat avec pharmacien/livreur
  ```
- [x] Configurer les guards de navigation :
  - `authGuard` — Redirige vers `/auth/client/login` si non connecté (vérifie `AuthService.isLoggedIn()`)
  - `roleGuard` — Vérifie que le rôle est `CLIENT` (empêche un livreur d'accéder aux pages client)
- [x] Créer le service `AuthService` (appelle le backend NestJS qui relaie vers Vizyo Auth : login, register, refresh, logout, getMe, état via Signals)
- [x] Créer le service `ApiService` (HTTP client vers `http://localhost:3000` / `API_URL`)
- [x] Créer le service `StorageService` (wrapper `@capacitor/preferences` : tokens, user, remember email)
- [x] Configurer l'`authInterceptor` HTTP (via `withInterceptors()` dans `app.config.ts`) :
  - Injection automatique du Bearer token (`Authorization: Bearer <accessToken>`)
  - Refresh auto sur 401 avec code `TOKEN_EXPIRED` (appel `POST /auth/refresh`)
  - File d'attente des requêtes pendant le refresh
  - Déconnexion sur `TOKEN_INVALID` (redirect vers `/auth/client/login`)

---

### 2.2 — Authentification & Inscription (via Vizyo Auth)

> L'authentification est déléguée à **Vizyo Auth**. Le frontend communique avec l'API backend qui relaie vers Vizyo Auth.

- [x] **Page Login** (`/auth/login`)
  - Formulaire email + mot de passe
  - Toggle "Se souvenir de moi" (sauvegarde email dans localStorage)
  - Bouton de connexion avec loading state
  - Gestion des erreurs par code Vizyo Auth (`INVALID_CREDENTIALS`, `VIZYO_AUTH_UNAVAILABLE`, compte suspendu)
  - Lien "Créer un compte"

- [x] **Page Register** (`/auth/register`)
  - Formulaire : displayName, email, mot de passe (+ confirmation), prénom, nom, téléphone
  - Validation en temps réel (reactive forms)
  - Règles de mot de passe (min 8 chars)
  - Après inscription : écran de succès, redirection vers login

**API endpoints utilisés :**
```
POST /auth/register → { email, password, displayName, firstName?, lastName?, phone? }
POST /auth/login    → { email, password } → { accessToken, refreshToken, expiresIn }
POST /auth/refresh  → { refreshToken } → { accessToken, refreshToken, expiresIn }
POST /auth/logout   → { refreshToken }
GET  /auth/me       → VizgoAuthUser + données locales (rôle, statut, etc.)
```

---

### 2.3 — Profil client & documents de santé

- [x] **Page Profil** (`/client/profile`)
  - Affichage et modification des infos personnelles
  - Gestion des adresses de livraison (CRUD)
  - Upload carte vitale (photo via Capacitor Camera ou galerie)
  - Upload mutuelle (photo ou PDF)
  - Bouton déconnexion
  - Lien vers les CGU et politique de confidentialité

- [x] **Composant AddressForm** (modal)
  - Champs : label, rue, ville, code postal
  - Autocomplétion d'adresse (Google Places API)
  - Géocodage automatique (lat/lng)
  - Définir comme adresse par défaut

- [x] **Composant DocumentUpload** (réutilisable)
  - Prise de photo via `@capacitor/camera` (déjà installé)
  - Sélection depuis la galerie
  - Sélection de fichier PDF
  - Preview de l'image/document
  - Indicateur de progression d'upload
  - Affichage du document déjà uploadé (via signed URL du backend)

> **Déjà en place :** Les endpoints upload existent et valident MIME (JPEG, PNG, PDF), taille max (5-10 MB), et retournent des signed URLs avec expiration configurable (5 min pour documents santé).

**API endpoints :**
```
GET    /clients/me              → Profil client (à créer)
PATCH  /clients/me              → Mise à jour profil (à créer)
GET    /clients/me/addresses    → Liste des adresses (à créer)
POST   /clients/me/addresses    → Ajouter une adresse (à créer)
PATCH  /clients/me/addresses/:id → Modifier une adresse (à créer)
DELETE /clients/me/addresses/:id → Supprimer une adresse (à créer)
POST   /upload/carte-vitale     → ✅ Déjà implémenté (UploadModule)
POST   /upload/mutuelle         → ✅ Déjà implémenté (UploadModule)
```

---

### 2.4 — Accueil & sélection de pharmacie

- [x] **Page Home** (`/client/home`)
  - Demande de permission géolocalisation (Capacitor Geolocation)
  - Carte Google Maps avec les pharmacies à proximité (markers)
  - Liste des pharmacies triées par distance
  - Chaque pharmacie : nom, adresse, distance, horaires, statut ouvert/fermé
  - Barre de recherche par nom de pharmacie
  - Filtre : pharmacies de garde uniquement

- [x] **Page Pharmacie** (`/client/pharmacy/:id`)
  - Informations complètes (nom, adresse, horaires, téléphone)
  - Catalogue des produits parapharmacie / OTC
  - Filtres par catégorie (Hygiène, Bébé, OTC, Parapharmacie, etc.)
  - Recherche par nom de produit
  - Bouton "Commander avec ordonnance"
  - Bouton "Voir le panier"

- [x] **Service GeolocationService** (utilise `@capacitor/geolocation` — déjà installé)
  - Demande de permission GPS
  - Récupération de la position actuelle
  - Fallback sur la dernière position connue (stockée via `@capacitor/preferences`)
  - Gestion du cas "permission refusée" → saisie manuelle de l'adresse

**API endpoints :**
```
GET /pharmacies?lat=x&lng=y&radius=5000  → Pharmacies à proximité
GET /pharmacies/:id                       → Détail pharmacie
GET /pharmacies/:id/products?category=x   → Catalogue produits
GET /pharmacies/on-duty?city=Toulouse     → Pharmacies de garde
```

---

### 2.5 — Commande (avec ou sans ordonnance)

- [x] **Page Nouvelle Commande** (`/tabs/order`) — Flow multi-étapes :

  **Étape 1 — Type de commande**
  - Choix : "Avec ordonnance" / "Sans ordonnance (parapharmacie)"
  - Si ordonnance : upload photo/PDF via `@capacitor/camera` → `POST /upload/ordonnance` (✅ endpoint déjà en place)

  **Étape 2 — Sélection pharmacie**
  - Carte avec pharmacies géolocalisées
  - Ou sélection dans la liste
  - Affichage de l'estimation des frais de livraison (basée sur la distance)

  **Étape 3 — Produits complémentaires (optionnel)**
  - Catalogue parapharmacie de la pharmacie sélectionnée
  - Ajout au panier avec quantité (+/-)
  - Recherche par nom

  **Étape 4 — Questionnaire de santé** (si ordonnance)
  - Formulaire dynamique :
    - Allergies connues ?
    - Traitements en cours ?
    - Femme enceinte / allaitante ?
    - Antécédents médicaux pertinents ?
  - Données envoyées au pharmacien avec la commande

  **Étape 4b — Documents de santé** (si ordonnance)
  - Carte Vitale : **obligatoire** pour le tiers payant (réglementation juin 2025). Bloque la progression sauf bypass explicite ("Je souhaite avancer les frais moi-même")
  - Mutuelle : **optionnelle** (recommandée, couvre le reste à charge)
  - Pré-remplissage depuis le profil client (`carteVitaleUrl`, `mutuelleUrl`)
  - Upload via `DocumentUploadComponent` réutilisé (endpoints `/upload/carte-vitale`, `/upload/mutuelle`)
  - Documents sauvegardés dans le profil client pour les commandes futures

  **Étape 5 — Adresse de livraison**
  - Sélection parmi les adresses enregistrées
  - Ou ajout d'une nouvelle adresse
  - Affichage du calcul des frais de livraison

  **Étape 6 — Récapitulatif & paiement**
  - Résumé : produits, ordonnance (aperçu), adresse, frais
  - Total = produits + frais de livraison
  - Note : le prix des médicaments sur ordonnance sera confirmé par la pharmacie
  - Intégration Stripe Elements (CB, Apple Pay, Google Pay)
  - Bouton "Confirmer et payer"

- [x] **Service CartService** (state management)
  - Gestion locale du panier (produits + quantités)
  - Calcul du sous-total produits
  - Calcul des frais de livraison (7,99€ < 3km, +1€/km)
  - Persistance locale du panier via `@capacitor/preferences` (déjà installé)

**API endpoints :**
```
POST /orders                → Créer une commande (à créer)
POST /upload/ordonnance     → ✅ Déjà implémenté (UploadModule)
GET  /orders/:id/delivery-fee?addressId=x → Calcul frais livraison
POST /payments/create-intent → Créer un PaymentIntent Stripe
POST /payments/confirm       → Confirmer le paiement
```

**Points d'attention :**
- Le paiement est capturé immédiatement mais les médicaments sur ordonnance n'ont pas de prix avant validation pharmacie → utiliser un `PaymentIntent` avec `capture_method: manual` si ordonnance
- L'upload de l'ordonnance est chiffré et transmis uniquement à la pharmacie sélectionnée
- Le questionnaire de santé est obligatoire si ordonnance (réglementation)

---

### 2.6 — Suivi de commande en temps réel

- [x] **Page Détail Commande** (`/order/:id`)
  - Statut actuel avec stepper visuel (CREATED → ... → DELIVERED)
  - Quand `IN_DELIVERY` : carte avec position GPS du livreur en temps réel
  - Estimation du temps d'arrivée
  - Informations du livreur (prénom, véhicule, note moyenne)
  - Boutons : "Contacter le livreur", "Contacter la pharmacie", "Annuler"
  - Annulation possible uniquement si statut < `PICKED_UP`

- [x] **Service WebSocketService**
  - Connexion Socket.io au backend
  - Authentification via JWT sur le handshake
  - Channels :
    - `order:${orderId}:status` → Changements de statut
    - `order:${orderId}:driver-location` → Position GPS du livreur
    - `order:${orderId}:messages` → Nouveaux messages chat
  - Reconnexion automatique en cas de déconnexion
  - Gestion du passage en arrière-plan (Capacitor App Lifecycle)

- [x] **Notifications push**
  - Notification à chaque changement de statut de la commande
  - Notification de message chat
  - Deep linking : cliquer sur la notification ouvre la commande concernée

**API backend (WebSocket) :**
```
Gateway Socket.io sur /ws
Events:
  - join-order     → { orderId }
  - leave-order    → { orderId }
  - order-status   → { orderId, status, timestamp }
  - driver-location → { orderId, lat, lng, timestamp }
  - new-message    → { orderId, message }
```

---

### 2.7 — Chat

- [x] **Page Chat** (`/chat/:orderId`)
  - Liste des messages (style messagerie)
  - Distinction des interlocuteurs (pharmacien / livreur)
  - Envoi de message texte
  - Envoi de photo (Capacitor Camera)
  - Messages temps réel via Socket.io
  - Indicateur "vu" / "non lu"
  - Scroll auto vers le bas sur nouveau message

**API endpoints :**
```
GET  /orders/:id/messages          → Historique des messages
POST /orders/:id/messages          → Envoyer un message
PATCH /orders/:id/messages/read    → Marquer comme lus
```

---

### 2.8 — Historique des commandes

- [x] **Page Orders** (`/tabs/orders`)
  - Liste des commandes triées par date (plus récentes en premier)
  - Filtres : En cours / Terminées / Annulées
  - Chaque commande : pharmacie, date, montant, statut avec badge coloré
  - Clic → détail commande (`/order/:id`)
  - Bouton "Re-commander" sur les commandes terminées

- [x] **Composant OrderCard** (réutilisable)
  - Nom pharmacie + icône
  - Date formatée
  - Montant total
  - Badge statut (couleur selon état)
  - Nombre d'articles

**API endpoints :**
```
GET /orders?status=DELIVERED&page=1&limit=20  → Commandes filtrées
GET /orders/:id                               → Détail commande
POST /orders/:id/reorder                      → Re-commander (clone)
```

---

### 2.9 — Notation du livreur

- [x] **Modal Rating** (après livraison)
  - Apparaît automatiquement après le passage au statut DELIVERED
  - Étoiles 1-5 avec animation
  - Commentaire optionnel
  - Bouton "Envoyer" / "Plus tard"
  - Possibilité de noter ultérieurement depuis l'historique

**API endpoint :**
```
POST /orders/:id/review → { rating, comment }
```

---

### 2.10 — Backend API (endpoints Phase 2)

> **Déjà en place (Phase 1) :** AuthModule (register, login, refresh, logout, me), UsersModule (findByVizgoAuthId, createWithRole, syncFromVizgoAuth), UploadModule (5 endpoints), VizgoAuthModule (global), JwtAuthGuard (global via APP_GUARD), ThrottlerGuard (global), Swagger, Pino logger. Tous les modèles Prisma sont définis et migrés.

- [x] **ClientsModule** (extension du UsersModule existant)
  - CRUD profil client (`/clients/me`)
  - CRUD adresses (`/clients/me/addresses`)
  - Note : upload documents santé via UploadModule déjà en place

- [x] **PharmaciesModule** (le module existe, étendre les endpoints)
  - Liste pharmacies géolocalisées (calcul Haversine sur lat/lng du modèle Pharmacy)
  - Détail pharmacie
  - Catalogue produits avec filtres et pagination

- [x] **OrdersModule** (le module existe, implémenter la logique)
  - Création de commande (validation, calcul frais, lien avec Address existante)
  - Changement de statut (state machine avec validation des transitions — enum `OrderStatus` déjà défini : CREATED → PENDING_PHARMACY → ACCEPTED/REFUSED → READY → DRIVER_ASSIGNED → PICKED_UP → IN_DELIVERY → DELIVERED/CANCELLED)
  - Annulation (vérification du statut)
  - Historique paginé avec filtres
  - Re-commande

- [x] **PaymentsModule** (le module existe, implémenter Stripe)
  - Intégration Stripe :
    - Création PaymentIntent
    - Webhook de confirmation (rawBody + signature)
    - Gestion des remboursements (annulation)
    - Capture manuelle (ordonnances)
  - Frontend : Stripe Elements intégré dans le flow commande (step payment)

- [x] **ChatModule** (le module existe, implémenter Socket.io)
  - Gateway Socket.io (NestJS `@WebSocketGateway` — `@nestjs/websockets` + `socket.io` déjà installés)
  - CRUD messages (modèle `Message` avec `orderId`, `senderId`, `content`, `isRead`)
  - Broadcast temps réel par orderId

- [x] **NotificationsModule** (le module existe, implémenter Firebase)
  - Envoi de notifications push via Firebase Admin SDK (graceful fallback dev)
  - Stockage des FCM tokens par utilisateur (modèle DeviceToken)
  - Templates de notification par type d'événement (order status, new message)
  - Frontend : PushNotificationService avec Capacitor push-notifications

---

## ✅ Critères de validation (Definition of Done)

- [x] Un client peut s'inscrire, vérifier son téléphone et se connecter
- [x] Un client peut voir les pharmacies à proximité sur la carte
- [x] Un client peut créer une commande avec ordonnance (upload photo)
- [x] Un client peut créer une commande parapharmacie sans ordonnance
- [x] Le paiement Stripe fonctionne (mode test)
- [x] Le suivi en temps réel du livreur s'affiche sur la carte
- [x] Le chat fonctionne en temps réel entre client et pharmacien
- [ ] Les notifications push sont reçues sur mobile (natif uniquement — à tester post-Phase 5)
- [x] L'historique des commandes est accessible et filtrable
- [x] L'app se build correctement pour Android (APK) et web (PWA)

---

## 🔧 Améliorations apportées pendant les tests manuels

> Ces fonctionnalités ont été ajoutées ou corrigées durant la phase de tests manuels (10 flows validés).

### Nouvelles fonctionnalités

| Fonctionnalité | Détails |
|----------------|---------|
| **Navigation par onglets** | `ClientTabsPage` avec `IonTabs` / `IonTabBar` — 3 onglets : Accueil, Commandes, Profil. Les pages de détail (pharmacie, commande, chat) s'affichent en plein écran sans la barre d'onglets |
| **Commandes actives sur l'accueil** | Section "Commandes en cours" sur la page Home avec cartes cliquables, mise à jour temps réel via WebSocket (`orderStatus$`) |
| **Rafraîchissement onglets** | `ViewWillEnter` + `ionViewWillEnter()` sur HomePage et OrdersPage pour recharger les données quand l'onglet redevient actif (Ionic cache les pages d'onglets) |
| **Reorder via wizard** | La re-commande pré-remplit le panier + sélectionne la pharmacie, puis navigue vers le wizard de commande pour passer par le paiement Stripe |
| **Wizard contexte panier** | "Voir le panier" depuis la fiche pharmacie affiche un résumé du panier + carte optionnelle pour ajouter une ordonnance au lieu du sélecteur binaire classique (signal `startedFromCart`) |
| **Documents de santé (wizard)** | Étape "Documents de santé" entre questionnaire et adresse (commandes ordonnance uniquement). Carte Vitale **obligatoire** (tiers payant, réglementation juin 2025) avec bypass explicite. Mutuelle **optionnelle**. Pré-remplissage depuis le profil client |
| **Récapitulatif enrichi** | Le step récapitulatif affiche toutes les informations en sections structurées : type de commande + statut ordonnance, pharmacie, adresse de livraison + distance, questionnaire de santé (allergies, traitements, grossesse, antécédents), documents de santé avec badges visuels (Fournie/Non fournie), articles détaillés, totaux |
| **Section documents profil améliorée** | Bannière informative (réglementation juin 2025), badges de statut (Fourni/Non fourni/Optionnel) au-dessus de chaque zone d'upload, explication contextuelle |

### Bugs corrigés

| Bug | Correctif |
|-----|-----------|
| **Messages chat dupliqués** | Race condition HTTP response vs WebSocket broadcast — ajout d'une vérification `alreadyExists` par `msg.id` avant insertion |
| **Orders page redirige vers home** | Remplacé la navigation directe par un système de tabs Ionic (`IonTabs`), résolvant les problèmes de rechargement de page et re-exécution des guards |
| **Liste commandes non rafraîchie** | Ajout de `ionViewWillEnter()` pour recharger les données au retour sur l'onglet (Ionic cache les tab pages, `ngOnInit` ne se relance pas) |
| **Reorder sans paiement** | L'ancien endpoint `POST /orders/:id/reorder` créait une commande directement. Corrigé en passant par le wizard complet avec paiement Stripe |
| **Auth sync après login** | Correction de la synchronisation des données utilisateur entre Vizyo Auth et la base locale |
| **Total paiement incorrect** | Correction du calcul du total (produits + frais livraison + commission plateforme) |
| **WebSocket token key** | Correction de la clé utilisée pour le token dans le handshake WebSocket |

### Structure de routing finale

```
ClientTabsPage (IonTabs — barre d'onglets en bas)
├── /client/home          → HomePage (+ section commandes actives)
├── /client/orders        → OrdersPage (filtres, re-commander)
└── /client/profile       → ProfilePage

Routes plein écran (sans barre d'onglets) :
├── /client/pharmacy/:id  → PharmacyDetailPage
├── /client/order/new     → OrderNewPage (wizard multi-étapes + paiement)
├── /client/order/:id     → OrderDetailPage (suivi temps réel)
└── /client/chat/:orderId → ChatPage
```

---

## ⚠️ Points d'attention techniques

1. **Stripe PaymentIntent** — Pour les commandes avec ordonnance, le montant final n'est pas connu avant validation pharmacie. Utiliser `capture_method: manual` et capturer après validation du prix par le pharmacien.
2. **Géolocalisation** — `@capacitor/geolocation` déjà installé. Toujours demander la permission poliment avec un modal explicatif AVANT le prompt système. Avoir un fallback (saisie manuelle).
3. **Socket.io** — `@nestjs/websockets` + `socket.io` déjà installés côté backend. Gérer la reconnexion automatique et la synchronisation d'état après reconnexion.
4. **Offline** — L'app doit gérer gracieusement les cas de perte de connexion (messages d'erreur clairs, retry).
5. **Performance carte** — Limiter le nombre de markers affichés (clustering si > 50 pharmacies).
6. **Images ordonnance** — Compresser les images avant upload (max 2000px). L'UploadService backend valide déjà les MIME types (JPEG, PNG, PDF) et limite la taille à 10 MB.
7. **Composants Ionic standalone** — Utiliser les imports standalone Ionic (`import { IonButton, IonContent, ... } from '@ionic/angular/standalone'`), pas le module `IonicModule`.
8. **Prisma 7** — Utiliser le pattern Driver Adapter (`@prisma/adapter-pg` + `pg`). Le `PrismaService` existant injecte l'adapter.
9. **Tests** — Vitest (pas Jest). Les tests Angular utilisent `@analogjs/vitest-angular`.

# Phase 2 — Application Mobile : Module Client

> **Durée estimée :** 4-5 semaines
> **Priorité :** 🔴 Critique — Cœur de l'expérience utilisateur
> **Statut :** ⬜ Non commencé
> **Dépend de :** Phase 1 (Setup)
> **Application :** `apps/mobile` (rôle CLIENT)

---

## 🎯 Objectifs

Développer le module client de l'application mobile : inscription, commande avec ou sans ordonnance, paiement, suivi en temps réel et chat. L'app `apps/mobile` regroupe les rôles Client et Livreur (voir Phase 4) avec un routing par rôle. Elle est fonctionnelle sur le web (PWA), Android et iOS depuis le même codebase Ionic/Angular/Capacitor.

---

## 📋 Tâches détaillées

### 2.1 — Architecture frontend & navigation

- [ ] Configurer le routing Angular avec lazy loading (rôle CLIENT dans `apps/mobile`) :
  ```
  /welcome              → Écran d'accueil (choix du rôle : Client / Livreur)
  /auth/client/login    → Connexion client
  /auth/client/register → Inscription client
  /auth/verify-otp      → Vérification OTP (partagé)
  /auth/forgot-password → Mot de passe oublié (partagé)
  /client/home          → Accueil (pharmacies à proximité)
  /client/orders        → Historique commandes
  /client/profile       → Profil & paramètres
  /client/pharmacy/:id  → Fiche pharmacie + catalogue
  /client/order/new     → Nouvelle commande (multi-étapes)
  /client/order/:id     → Détail commande + suivi temps réel
  /client/chat/:orderId → Chat avec pharmacien/livreur
  ```
- [ ] Configurer les guards de navigation :
  - `AuthGuard` — Redirige vers `/auth/login` si non connecté
  - `VerifiedGuard` — Redirige vers `/auth/verify-otp` si téléphone non vérifié
- [ ] Créer le service `AuthService` (gestion JWT, refresh, état utilisateur)
- [ ] Créer le service `ApiService` (HTTP client avec interceptors JWT)
- [ ] Configurer l'interceptor HTTP pour le refresh automatique du token
- [ ] Configurer le stockage sécurisé du token (`@capacitor/preferences` ou `Ionic Storage`)

---

### 2.2 — Authentification & Inscription

- [ ] **Page Login** (`/auth/login`)
  - Formulaire email + mot de passe
  - Lien "Mot de passe oublié"
  - Lien "Créer un compte"
  - Bouton de connexion avec loading state
  - Gestion des erreurs (identifiants invalides, compte bloqué)

- [ ] **Page Register** (`/auth/register`)
  - Formulaire multi-étapes :
    - Étape 1 : Email + mot de passe (avec confirmation)
    - Étape 2 : Prénom + nom + numéro de téléphone
    - Étape 3 : Envoi et vérification OTP SMS
  - Validation en temps réel (reactive forms)
  - Règles de mot de passe (min 8 chars, 1 majuscule, 1 chiffre)

- [ ] **Page Verify OTP** (`/auth/verify-otp`)
  - Input 6 chiffres avec auto-focus entre les champs
  - Timer de renvoi OTP (60 secondes)
  - Bouton "Renvoyer le code"

- [ ] **Page Forgot Password** (`/auth/forgot-password`)
  - Formulaire email → envoi lien de réinitialisation
  - Page de réinitialisation (nouveau mot de passe)

**API endpoints utilisés :**
```
POST /auth/register     → { email, password, firstName, lastName, phone }
POST /auth/login        → { email, password } → { accessToken, refreshToken }
POST /auth/send-otp     → { phone }
POST /auth/verify-otp   → { phone, code }
POST /auth/refresh      → { refreshToken } → { accessToken, refreshToken }
POST /auth/forgot-password → { email }
POST /auth/reset-password  → { token, newPassword }
```

---

### 2.3 — Profil client & documents de santé

- [ ] **Page Profil** (`/tabs/profile`)
  - Affichage et modification des infos personnelles
  - Gestion des adresses de livraison (CRUD)
  - Upload carte vitale (photo via Capacitor Camera ou galerie)
  - Upload mutuelle (photo ou PDF)
  - Bouton déconnexion
  - Lien vers les CGU et politique de confidentialité

- [ ] **Composant AddressForm** (modal)
  - Champs : label, rue, ville, code postal
  - Autocomplétion d'adresse (Google Places API)
  - Géocodage automatique (lat/lng)
  - Définir comme adresse par défaut

- [ ] **Composant DocumentUpload** (réutilisable)
  - Prise de photo (Capacitor Camera)
  - Sélection depuis la galerie
  - Sélection de fichier PDF
  - Preview de l'image/document
  - Indicateur de progression d'upload
  - Affichage du document déjà uploadé

**API endpoints :**
```
GET    /clients/me              → Profil client
PATCH  /clients/me              → Mise à jour profil
GET    /clients/me/addresses    → Liste des adresses
POST   /clients/me/addresses    → Ajouter une adresse
PATCH  /clients/me/addresses/:id → Modifier une adresse
DELETE /clients/me/addresses/:id → Supprimer une adresse
POST   /upload/carte-vitale     → Upload carte vitale
POST   /upload/mutuelle         → Upload mutuelle
```

---

### 2.4 — Accueil & sélection de pharmacie

- [ ] **Page Home** (`/tabs/home`)
  - Demande de permission géolocalisation (Capacitor Geolocation)
  - Carte Google Maps avec les pharmacies à proximité (markers)
  - Liste des pharmacies triées par distance
  - Chaque pharmacie : nom, adresse, distance, horaires, statut ouvert/fermé
  - Barre de recherche par nom de pharmacie
  - Filtre : pharmacies de garde uniquement

- [ ] **Page Pharmacie** (`/pharmacy/:id`)
  - Informations complètes (nom, adresse, horaires, téléphone)
  - Catalogue des produits parapharmacie / OTC
  - Filtres par catégorie (Hygiène, Bébé, OTC, Parapharmacie, etc.)
  - Recherche par nom de produit
  - Bouton "Commander avec ordonnance"
  - Bouton "Voir le panier"

- [ ] **Service GeolocationService**
  - Demande de permission GPS
  - Récupération de la position actuelle
  - Fallback sur la dernière position connue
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

- [ ] **Page Nouvelle Commande** (`/tabs/order`) — Flow multi-étapes :

  **Étape 1 — Type de commande**
  - Choix : "Avec ordonnance" / "Sans ordonnance (parapharmacie)"
  - Si ordonnance : upload photo/PDF via Capacitor Camera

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

- [ ] **Service CartService** (state management)
  - Gestion locale du panier (produits + quantités)
  - Calcul du sous-total produits
  - Calcul des frais de livraison (7,99€ < 3km, +1€/km)
  - Persistance locale du panier (Ionic Storage)

**API endpoints :**
```
POST /orders                → Créer une commande
POST /upload/ordonnance     → Upload ordonnance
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

- [ ] **Page Détail Commande** (`/order/:id`)
  - Statut actuel avec stepper visuel (CREATED → ... → DELIVERED)
  - Quand `IN_DELIVERY` : carte avec position GPS du livreur en temps réel
  - Estimation du temps d'arrivée
  - Informations du livreur (prénom, véhicule, note moyenne)
  - Boutons : "Contacter le livreur", "Contacter la pharmacie", "Annuler"
  - Annulation possible uniquement si statut < `PICKED_UP`

- [ ] **Service WebSocketService**
  - Connexion Socket.io au backend
  - Authentification via JWT sur le handshake
  - Channels :
    - `order:${orderId}:status` → Changements de statut
    - `order:${orderId}:driver-location` → Position GPS du livreur
    - `order:${orderId}:messages` → Nouveaux messages chat
  - Reconnexion automatique en cas de déconnexion
  - Gestion du passage en arrière-plan (Capacitor App Lifecycle)

- [ ] **Notifications push**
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

- [ ] **Page Chat** (`/chat/:orderId`)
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

- [ ] **Page Orders** (`/tabs/orders`)
  - Liste des commandes triées par date (plus récentes en premier)
  - Filtres : En cours / Terminées / Annulées
  - Chaque commande : pharmacie, date, montant, statut avec badge coloré
  - Clic → détail commande (`/order/:id`)
  - Bouton "Re-commander" sur les commandes terminées

- [ ] **Composant OrderCard** (réutilisable)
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

- [ ] **Modal Rating** (après livraison)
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

- [ ] **UsersModule / ClientsModule**
  - CRUD profil client
  - CRUD adresses
  - Upload documents de santé

- [ ] **PharmaciesModule**
  - Liste pharmacies géolocalisées (PostGIS ou calcul Haversine)
  - Détail pharmacie
  - Catalogue produits avec filtres et pagination

- [ ] **OrdersModule**
  - Création de commande (validation, calcul frais)
  - Changement de statut (state machine avec validation des transitions)
  - Annulation (vérification du statut)
  - Historique paginé avec filtres
  - Re-commande

- [ ] **PaymentsModule**
  - Intégration Stripe :
    - Création PaymentIntent
    - Webhook de confirmation
    - Gestion des remboursements (annulation)
  - Stripe Connect setup (pour les futurs payouts livreurs/pharmacies)

- [ ] **ChatModule**
  - Gateway Socket.io (NestJS `@WebSocketGateway`)
  - CRUD messages
  - Broadcast temps réel par orderId

- [ ] **NotificationsModule**
  - Envoi de notifications push via Firebase Admin SDK
  - Stockage des FCM tokens par utilisateur
  - Templates de notification par type d'événement

---

## ✅ Critères de validation (Definition of Done)

- [ ] Un client peut s'inscrire, vérifier son téléphone et se connecter
- [ ] Un client peut voir les pharmacies à proximité sur la carte
- [ ] Un client peut créer une commande avec ordonnance (upload photo)
- [ ] Un client peut créer une commande parapharmacie sans ordonnance
- [ ] Le paiement Stripe fonctionne (mode test)
- [ ] Le suivi en temps réel du livreur s'affiche sur la carte
- [ ] Le chat fonctionne en temps réel entre client et pharmacien
- [ ] Les notifications push sont reçues sur mobile
- [ ] L'historique des commandes est accessible et filtrable
- [ ] L'app se build correctement pour Android (APK) et web (PWA)

---

## ⚠️ Points d'attention techniques

1. **Stripe PaymentIntent** — Pour les commandes avec ordonnance, le montant final n'est pas connu avant validation pharmacie. Utiliser `capture_method: manual` et capturer après validation du prix par le pharmacien.
2. **Géolocalisation** — Toujours demander la permission poliment avec un modal explicatif AVANT le prompt système. Avoir un fallback (saisie manuelle).
3. **Socket.io** — Gérer la reconnexion automatique et la synchronisation d'état après reconnexion (re-fetch du statut commande).
4. **Offline** — L'app doit gérer gracieusement les cas de perte de connexion (messages d'erreur clairs, retry).
5. **Performance carte** — Limiter le nombre de markers affichés (clustering si > 50 pharmacies).
6. **Images ordonnance** — Compresser les images avant upload (max 2000px de large, qualité 80%).

# Phase 1 — Setup & Infrastructure

> **Durée estimée :** 2 semaines
> **Priorité :** 🔴 Critique — Fondation de tout le projet
> **Statut :** ✅ Terminé

---

## 🎯 Objectifs

Mettre en place l'ensemble de l'infrastructure technique du projet : monorepo, backend API, base de données, authentification et environnement Docker. À la fin de cette phase, l'architecture est fonctionnelle et prête à accueillir les développements métier.

---

## 📋 Tâches détaillées

### 1.1 — Initialisation du monorepo Nx

- [x] Créer le workspace Nx avec le preset Angular
- [x] Configurer la structure des applications :
  - `apps/api` → Backend NestJS
  - `apps/dashboard` → Dashboard Angular (Pharmacie + Admin, routing par rôle)
  - `apps/mobile` → App Ionic/Angular/Capacitor (Client + Livreur, routing par rôle)
- [x] Configurer les librairies partagées :
  - `libs/shared/models` → Interfaces TypeScript (User, Order, Pharmacy, etc.)
  - `libs/shared/utils` → Fonctions utilitaires (formatage dates, validation, etc.)
  - `libs/shared/constants` → Constantes partagées (statuts commande, rôles, etc.)
  - `libs/ui` → Composants UI partagés entre les apps
- [x] Configurer les alias de paths dans `tsconfig.base.json`
- [x] Vérifier que chaque app se build et se lance indépendamment

**Points d'attention :**
- Utiliser Nx >= 19 pour la compatibilité Angular 19
- Préférer les **standalone components** Angular (pas de NgModules)
- Configurer `strictNullChecks: true` et `strict: true` dans le tsconfig global

---

### 1.2 — Setup Backend NestJS

- [x] Générer l'application NestJS dans `apps/api`
- [x] Configurer les modules de base :
  - `AuthModule`
  - `UsersModule`
  - `PharmaciesModule`
  - `DriversModule`
  - `OrdersModule`
  - `ProductsModule`
  - `ChatModule`
  - `NotificationsModule`
  - `UploadModule`
  - `AdminModule`
- [x] Configurer la validation globale (`class-validator` + `class-transformer`)
- [x] Configurer le pipe de validation global dans `main.ts`
- [x] Configurer CORS (origines autorisées par environnement)
- [x] Configurer le rate limiting global (`@nestjs/throttler`)
- [x] Configurer le logging structuré (Winston ou Pino)
- [x] Configurer Swagger/OpenAPI pour la documentation auto de l'API
- [x] Configurer les variables d'environnement (`.env` + `@nestjs/config`)

**Variables d'environnement à prévoir (.env.example) :**
```env
# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/livrasante

# Vizyo Auth (Authentification déléguée)
VIZYO_AUTH_URL=https://api.auth.vizyoagency.com
VIZYO_AUTH_APP_ID=xxx
VIZYO_AUTH_APP_SECRET=xxx
VIZYO_AUTH_HMAC_ENABLED=false
VIZYO_AUTH_APP_INTERNAL_ID=

# Storage (S3 compatible)
S3_ENDPOINT=http://localhost:9000
S3_ACCESS_KEY=xxx
S3_SECRET_KEY=xxx
S3_BUCKET_NAME=livrasante-uploads

# Stripe
STRIPE_SECRET_KEY=xxx
STRIPE_WEBHOOK_SECRET=xxx

# Firebase (notifications push)
FIREBASE_PROJECT_ID=xxx
FIREBASE_PRIVATE_KEY=xxx
FIREBASE_CLIENT_EMAIL=xxx

# App
APP_URL=https://livrasante.fr
API_PORT=3000
NODE_ENV=development
```

---

### 1.3 — Base de données PostgreSQL + Prisma

- [x] Installer et configurer Prisma dans `apps/api`
- [x] Créer le schéma Prisma complet (`prisma/schema.prisma`) — voir détail ci-dessous
- [x] Exécuter la première migration (`npx prisma migrate dev --name init`)
- [x] Créer un seed de développement (`prisma/seed.ts`)
- [x] Configurer le `PrismaService` injectable dans NestJS

**Schéma Prisma complet :**

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ─── Enums ──────────────────────────────────────────

enum UserRole {
  CLIENT
  PHARMACY
  DRIVER
  ADMIN
}

enum OrderStatus {
  CREATED
  PENDING_PHARMACY
  ACCEPTED
  READY
  DRIVER_ASSIGNED
  PICKED_UP
  IN_DELIVERY
  DELIVERED
  CANCELLED
  REFUSED
}

enum VehicleType {
  BICYCLE
  SCOOTER
  CAR
}

// ─── Auth & Users ───────────────────────────────────

model User {
  id            String    @id @default(cuid())
  vizgoAuthId   String    @unique    // Lien vers Vizyo Auth (ID externe)
  email         String    @unique
  displayName   String
  phone         String?   @unique
  role          UserRole
  isVerified    Boolean   @default(false)
  isActive      Boolean   @default(true)
  lastLoginAt   DateTime?
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  client        Client?
  pharmacy      Pharmacy?
  driver        Driver?
  messages      Message[]
}

// Note : pas de RefreshToken — les tokens sont gérés par Vizyo Auth

// ─── Client ─────────────────────────────────────────

model Client {
  id              String   @id @default(cuid())
  userId          String   @unique
  firstName       String
  lastName        String
  carteVitaleUrl  String?
  mutuelleUrl     String?
  createdAt       DateTime @default(now())

  user            User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  addresses       Address[]
  orders          Order[]
  reviews         Review[]
}

model Address {
  id          String  @id @default(cuid())
  clientId    String
  label       String
  street      String
  city        String
  postalCode  String
  lat         Float
  lng         Float
  isDefault   Boolean @default(false)

  client      Client  @relation(fields: [clientId], references: [id], onDelete: Cascade)
  orders      Order[]
}

// ─── Pharmacy ───────────────────────────────────────

model Pharmacy {
  id            String   @id @default(cuid())
  userId        String   @unique
  name          String
  siret         String   @unique
  licenceUrl    String?
  address       String
  city          String
  postalCode    String
  lat           Float
  lng           Float
  phone         String?
  isValidated   Boolean  @default(false)
  openingHours  Json?
  createdAt     DateTime @default(now())

  user          User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  products      Product[]
  orders        Order[]
}

// ─── Driver ─────────────────────────────────────────

model Driver {
  id            String      @id @default(cuid())
  userId        String      @unique
  firstName     String
  lastName      String
  idDocUrl      String?
  kbisUrl       String?
  ribIban       String?
  vehicleType   VehicleType @default(BICYCLE)
  isValidated   Boolean     @default(false)
  isAvailable   Boolean     @default(false)
  currentLat    Float?
  currentLng    Float?
  createdAt     DateTime    @default(now())

  user          User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  orders        Order[]
  reviews       Review[]
}

// ─── Products ───────────────────────────────────────

model Product {
  id          String   @id @default(cuid())
  pharmacyId  String
  name        String
  description String?
  category    String
  price       Float
  imageUrl    String?
  inStock     Boolean  @default(true)
  createdAt   DateTime @default(now())

  pharmacy    Pharmacy    @relation(fields: [pharmacyId], references: [id], onDelete: Cascade)
  orderItems  OrderItem[]

  @@index([pharmacyId, category])
  @@index([pharmacyId, inStock])
}

// ─── Orders ─────────────────────────────────────────

model Order {
  id              String      @id @default(cuid())
  clientId        String
  pharmacyId      String
  driverId        String?
  addressId       String
  status          OrderStatus @default(CREATED)
  ordonnanceUrl   String?
  healthFormData  Json?
  totalAmount     Float       @default(0)
  deliveryFee     Float       @default(0)
  platformFee     Float       @default(0)
  refusalReason   String?
  cancelReason    String?
  deliveredAt     DateTime?
  createdAt       DateTime    @default(now())
  updatedAt       DateTime    @updatedAt

  client          Client      @relation(fields: [clientId], references: [id])
  pharmacy        Pharmacy    @relation(fields: [pharmacyId], references: [id])
  driver          Driver?     @relation(fields: [driverId], references: [id])
  address         Address     @relation(fields: [addressId], references: [id])
  items           OrderItem[]
  messages        Message[]
  payment         Payment?
  review          Review?

  @@index([clientId, status])
  @@index([pharmacyId, status])
  @@index([driverId, status])
  @@index([createdAt])
}

model OrderItem {
  id            String   @id @default(cuid())
  orderId       String
  productId     String?
  label         String
  quantity      Int      @default(1)
  unitPrice     Float
  isOrdonnance  Boolean  @default(false)

  order         Order    @relation(fields: [orderId], references: [id], onDelete: Cascade)
  product       Product? @relation(fields: [productId], references: [id])
}

// ─── Chat ───────────────────────────────────────────

model Message {
  id        String   @id @default(cuid())
  orderId   String
  senderId  String
  content   String
  isRead    Boolean  @default(false)
  createdAt DateTime @default(now())

  order     Order    @relation(fields: [orderId], references: [id], onDelete: Cascade)
  sender    User     @relation(fields: [senderId], references: [id])

  @@index([orderId, createdAt])
}

// ─── Payment ────────────────────────────────────────

model Payment {
  id              String   @id @default(cuid())
  orderId         String   @unique
  stripePaymentId String   @unique
  amount          Float
  platformFee     Float
  driverPayout    Float
  pharmacyPayout  Float
  status          String
  createdAt       DateTime @default(now())

  order           Order    @relation(fields: [orderId], references: [id])
}

// ─── Reviews ────────────────────────────────────────

model Review {
  id        String   @id @default(cuid())
  orderId   String   @unique
  clientId  String
  driverId  String
  rating    Int
  comment   String?
  createdAt DateTime @default(now())

  order     Order    @relation(fields: [orderId], references: [id])
  client    Client   @relation(fields: [clientId], references: [id])
  driver    Driver   @relation(fields: [driverId], references: [id])

  @@index([driverId])
}
```

**Seed de développement à créer :** 1 admin, 2 pharmacies (Toulouse), 3 clients, 2 livreurs, 10+ produits, quelques commandes.

---

### 1.4 — Système d'authentification (Vizyo Auth)

> **Authentification déléguée à [Vizyo Auth](https://api.auth.vizyoagency.com)** — service externe fourni par VIZYO Agency.
> L'API ne gère ni les mots de passe ni les tokens JWT directement. Tout est délégué à Vizyo Auth via son API REST.

**Architecture :**
- `VizgoAuthModule` (Global) — Service HTTP qui communique avec l'API Vizyo Auth (register, login, refresh, logout, getMe, gestion utilisateurs)
- `AuthModule` — Couche métier qui orchestre Vizyo Auth + synchronisation avec la base locale
- Validation des tokens via `passport-custom` (appel `GET /v1/auth/me` sur Vizyo Auth, car le secret JWT n'est pas accessible)

**Backend — Tâches :**

- [x] Créer le module `VizgoAuthModule` (Global) :
  - Service HTTP wrapper vers `VIZYO_AUTH_URL`
  - Headers : `X-App-Id`, `Authorization: Bearer`, signature HMAC optionnelle (`X-App-Signature` + `X-App-Timestamp`)
  - Méthodes : `register`, `login`, `refresh`, `logout`, `getMe`, `deleteUser`, gestion utilisateurs admin
  - Gestion d'erreurs avec transformation en HttpException NestJS
- [x] Créer/mettre à jour le module `AuthModule` :
  - `POST /auth/register` — Inscription via Vizyo Auth + création utilisateur local (avec rôle)
  - `POST /auth/login` — Connexion via Vizyo Auth → retourne `{ accessToken, refreshToken, expiresIn }`
  - `POST /auth/refresh` — Renouvellement via Vizyo Auth
  - `POST /auth/logout` — Révocation du refresh token via Vizyo Auth
  - `GET /auth/me` — Profil fusionné (données Vizyo Auth + données locales : rôle, statut, téléphone, etc.)
- [x] Implémenter la stratégie JWT (`passport-custom`) :
  - Extraire le Bearer token du header `Authorization`
  - Valider en appelant `VizgoAuthService.getMe(token)`
  - Chercher l'utilisateur local par `vizgoAuthId`
  - Retourner `JwtPayload { sub: localUserId, vizgoAuthId, email, role }`
- [x] Implémenter le Guard `JwtAuthGuard` :
  - Étend `AuthGuard('jwt')` de Passport
  - Vérifie le décorateur `@Public()` pour ignorer l'auth
- [x] Implémenter les Decorators :
  - `@CurrentUser()` — Récupère l'utilisateur depuis `req.user` (`JwtPayload`)
  - `@CurrentUser('id')` — Alias pour `sub` (ID local)
  - `@Public()` — Marque une route comme publique (pas d'auth requise)
- [x] Créer le `VizgoAuthExceptionFilter` :
  - Codes d'erreur : `TOKEN_EXPIRED`, `TOKEN_INVALID`, `INVALID_CREDENTIALS`, `EMAIL_ALREADY_EXISTS`, `USER_NOT_FOUND`, `VIZYO_AUTH_UNAVAILABLE`
  - Messages user-friendly en français
- [x] Rate limiting sur `/auth/*` (5 tentatives / minute)

**Schéma Prisma — Changements :**
- Champ `vizgoAuthId` (String, @unique) ajouté au modèle `User` — lien vers Vizyo Auth
- Champ `passwordHash` supprimé — les mots de passe sont gérés par Vizyo Auth
- Modèle `RefreshToken` supprimé — les tokens sont gérés par Vizyo Auth

**Variables d'environnement Vizyo Auth :**
```env
VIZYO_AUTH_URL=https://api.auth.vizyoagency.com
VIZYO_AUTH_APP_ID=your_app_id_here
VIZYO_AUTH_APP_SECRET=your_app_secret_here
VIZYO_AUTH_HMAC_ENABLED=false
VIZYO_AUTH_APP_INTERNAL_ID=        # Optionnel : pour la gestion admin des utilisateurs
```

**Frontend (apps/dashboard + apps/mobile) :**
- `AuthService` : état d'auth via Signals + BehaviorSubject, stockage tokens localStorage, redirection par rôle
- `authInterceptor` : injection automatique du Bearer token, refresh auto sur 401 `TOKEN_EXPIRED`, file d'attente des requêtes pendant le refresh
- `authGuard` : protection des routes, sauvegarde URL demandée pour redirection post-login
- `StorageService` : wrapper localStorage pour tokens et données utilisateur

---

### 1.5 — Upload de fichiers sécurisé

- [x] Configurer le module `UploadModule` avec stockage S3 compatible (MinIO en dev)
- [x] Endpoints :
  - `POST /upload/ordonnance` — Upload ordonnance (image/PDF, max 10MB)
  - `POST /upload/carte-vitale` — Upload carte vitale
  - `POST /upload/mutuelle` — Upload mutuelle
  - `POST /upload/document-kyc` — Upload documents livreur (ID, Kbis)
  - `POST /upload/product-image` — Upload image produit pharmacie
- [x] Validation des types MIME (JPEG, PNG, PDF uniquement)
- [x] Renommage sécurisé (UUID + timestamp)
- [x] Les URLs retournées sont des signed URLs (expiration configurable)

**⚠️ En production :** les données de santé (ordonnances, carte vitale) DOIVENT être chez un hébergeur certifié HDS.

---

### 1.6 — Docker & Environnement de développement

- [x] Créer `docker-compose.yml` :
  - `postgres:16-alpine` (port **5433** — PostgreSQL natif Windows occupe 5432)
  - `redis:7-alpine` (port 6379)
  - `minio/minio:latest` (ports 9000/9001)
- [x] Créer `Dockerfile.api` (build multi-stage NestJS)
- [x] Script `scripts/setup.sh` (docker-compose up + migrate + seed)
- [x] Documenter le README.md avec les instructions de setup

---

### 1.7 — CI/CD GitHub Actions

- [x] Créer `.github/workflows/ci.yml` :
  - Lint (ESLint) sur tout le monorepo
  - Type-check (TypeScript)
  - Tests unitaires (Vitest — pas Jest)
  - Build de toutes les apps (via `nx affected`)
- [x] Configurer les secrets GitHub pour le futur déploiement

---

### 1.8 — Setup de l'app Ionic/Capacitor

- [x] Configurer `apps/mobile` avec Ionic 8 + Angular 21 + Standalone Components
- [x] Ajouter Capacitor 8 à l'app mobile
- [x] Configurer les plugins Capacitor essentiels :
  - `@capacitor/camera` — Scan ordonnance / photo livraison
  - `@capacitor/geolocation` — Pharmacies proches / tracking GPS livreur
  - `@capacitor/push-notifications` — Notifications FCM
  - `@capacitor/keyboard` — Clavier mobile
  - `@capacitor/status-bar` — Barre d'état
  - `@capacitor/splash-screen` — Splash screen
  - `@capacitor/preferences` — Stockage local (tokens)
- [x] Configurer deux builds Capacitor (Client + Livreur) pour les stores :
  - `fr.livrasante.client` → "LivraSanté"
  - `fr.livrasante.livreur` → "LivraSanté Livreur"
- [x] Configurer le thème de base Ionic (couleurs LivraSanté) :
  ```scss
  --ion-color-primary: #1B7A4A;
  --ion-color-secondary: #2563EB;
  --ion-color-tertiary: #F59E0B;
  ```
- [x] Vérifier le build Android et iOS au moins une fois

---

## ✅ Critères de validation (Definition of Done)

- [x] `nx serve api` → L'API démarre sur le port 3000 sans erreur
- [x] `nx serve mobile` → L'app mobile (client + livreur) se lance dans le navigateur
- [x] `nx serve dashboard` → Le dashboard (pharmacie + admin) se lance dans le navigateur
- [x] `docker-compose up` → PostgreSQL, Redis, MinIO démarrent
- [x] `npx prisma migrate dev` → Les tables sont créées
- [x] `npx prisma db seed` → Les données de test sont insérées
- [x] `POST /auth/register` → Crée un utilisateur via Vizyo Auth + utilisateur local
- [x] `POST /auth/login` → Retourne des tokens Vizyo Auth (accessToken + refreshToken)
- [x] `GET /auth/me` → Retourne le profil fusionné (Vizyo Auth + données locales)
- [x] `POST /upload/ordonnance` → Upload un fichier avec succès
- [x] Swagger UI accessible sur `http://localhost:3000/api/docs`
- [x] Le CI GitHub Actions passe au vert

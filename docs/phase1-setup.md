# Phase 1 — Setup & Infrastructure

> **Durée estimée :** 2 semaines
> **Priorité :** 🔴 Critique — Fondation de tout le projet
> **Statut :** ⬜ Non commencé

---

## 🎯 Objectifs

Mettre en place l'ensemble de l'infrastructure technique du projet : monorepo, backend API, base de données, authentification et environnement Docker. À la fin de cette phase, l'architecture est fonctionnelle et prête à accueillir les développements métier.

---

## 📋 Tâches détaillées

### 1.1 — Initialisation du monorepo Nx

- [ ] Créer le workspace Nx avec le preset Angular
- [ ] Configurer la structure des applications :
  - `apps/api` → Backend NestJS
  - `apps/dashboard` → Dashboard Angular (Pharmacie + Admin, routing par rôle)
  - `apps/mobile` → App Ionic/Angular/Capacitor (Client + Livreur, routing par rôle)
- [ ] Configurer les librairies partagées :
  - `libs/shared/models` → Interfaces TypeScript (User, Order, Pharmacy, etc.)
  - `libs/shared/utils` → Fonctions utilitaires (formatage dates, validation, etc.)
  - `libs/shared/constants` → Constantes partagées (statuts commande, rôles, etc.)
  - `libs/ui` → Composants UI partagés entre les apps
- [ ] Configurer les alias de paths dans `tsconfig.base.json`
- [ ] Vérifier que chaque app se build et se lance indépendamment

**Points d'attention :**
- Utiliser Nx >= 19 pour la compatibilité Angular 19
- Préférer les **standalone components** Angular (pas de NgModules)
- Configurer `strictNullChecks: true` et `strict: true` dans le tsconfig global

---

### 1.2 — Setup Backend NestJS

- [ ] Générer l'application NestJS dans `apps/api`
- [ ] Configurer les modules de base :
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
- [ ] Configurer la validation globale (`class-validator` + `class-transformer`)
- [ ] Configurer le pipe de validation global dans `main.ts`
- [ ] Configurer CORS (origines autorisées par environnement)
- [ ] Configurer le rate limiting global (`@nestjs/throttler`)
- [ ] Configurer le logging structuré (Winston ou Pino)
- [ ] Configurer Swagger/OpenAPI pour la documentation auto de l'API
- [ ] Configurer les variables d'environnement (`.env` + `@nestjs/config`)

**Variables d'environnement à prévoir (.env.example) :**
```env
# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/livrasante

# JWT
JWT_SECRET=xxx
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=xxx
JWT_REFRESH_EXPIRES_IN=30d

# SMS / OTP
TWILIO_ACCOUNT_SID=xxx
TWILIO_AUTH_TOKEN=xxx
TWILIO_PHONE_NUMBER=+33xxx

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

- [ ] Installer et configurer Prisma dans `apps/api`
- [ ] Créer le schéma Prisma complet (`prisma/schema.prisma`) — voir détail ci-dessous
- [ ] Exécuter la première migration (`npx prisma migrate dev --name init`)
- [ ] Créer un seed de développement (`prisma/seed.ts`)
- [ ] Configurer le `PrismaService` injectable dans NestJS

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
  email         String    @unique
  phone         String?   @unique
  passwordHash  String
  role          UserRole
  isVerified    Boolean   @default(false)
  isActive      Boolean   @default(true)
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  client        Client?
  pharmacy      Pharmacy?
  driver        Driver?
  messages      Message[]
  refreshTokens RefreshToken[]
}

model RefreshToken {
  id        String   @id @default(cuid())
  userId    String
  token     String   @unique
  expiresAt DateTime
  createdAt DateTime @default(now())
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
  @@index([expiresAt])
}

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

### 1.4 — Système d'authentification

- [ ] Implémenter le module `AuthModule` :
  - `POST /auth/register` — Inscription (email + phone + mot de passe + rôle)
  - `POST /auth/login` — Connexion (email + mot de passe → JWT + refresh token)
  - `POST /auth/refresh` — Renouvellement du token
  - `POST /auth/send-otp` — Envoi du code OTP par SMS (Twilio)
  - `POST /auth/verify-otp` — Vérification OTP (validation du numéro)
  - `POST /auth/forgot-password` — Envoi lien de réinitialisation
  - `POST /auth/reset-password` — Réinitialisation du mot de passe
  - `POST /auth/logout` — Révocation du refresh token
- [ ] Implémenter les Guards :
  - `JwtAuthGuard` — Vérifie le JWT sur les routes protégées
  - `RolesGuard` — Vérifie le rôle (`@Roles('CLIENT', 'ADMIN')`)
- [ ] Implémenter les Decorators :
  - `@CurrentUser()` — Récupère l'utilisateur depuis le JWT
  - `@Roles(...roles)` — Définit les rôles autorisés
  - `@Public()` — Marque une route comme publique
- [ ] Hasher les mots de passe avec `bcrypt` (salt rounds: 12)
- [ ] Gérer la rotation des refresh tokens
- [ ] Rate limiting sur `/auth/*` (5 tentatives / minute)

**Le JWT contient :** `{ sub: userId, role: UserRole, email: string }`

---

### 1.5 — Upload de fichiers sécurisé

- [ ] Configurer le module `UploadModule` avec stockage S3 compatible (MinIO en dev)
- [ ] Endpoints :
  - `POST /upload/ordonnance` — Upload ordonnance (image/PDF, max 10MB)
  - `POST /upload/carte-vitale` — Upload carte vitale
  - `POST /upload/mutuelle` — Upload mutuelle
  - `POST /upload/document-kyc` — Upload documents livreur (ID, Kbis)
  - `POST /upload/product-image` — Upload image produit pharmacie
- [ ] Validation des types MIME (JPEG, PNG, PDF uniquement)
- [ ] Renommage sécurisé (UUID + timestamp)
- [ ] Les URLs retournées sont des signed URLs (expiration configurable)

**⚠️ En production :** les données de santé (ordonnances, carte vitale) DOIVENT être chez un hébergeur certifié HDS.

---

### 1.6 — Docker & Environnement de développement

- [ ] Créer `docker-compose.yml` :
  - `postgres:16-alpine` (port 5432)
  - `redis:7-alpine` (port 6379)
  - `minio/minio:latest` (ports 9000/9001)
- [ ] Créer `Dockerfile.api` (build multi-stage NestJS)
- [ ] Script `scripts/setup.sh` (docker-compose up + migrate + seed)
- [ ] Documenter le README.md avec les instructions de setup

---

### 1.7 — CI/CD GitHub Actions

- [ ] Créer `.github/workflows/ci.yml` :
  - Lint (ESLint) sur tout le monorepo
  - Type-check (TypeScript)
  - Tests unitaires (Jest)
  - Build de toutes les apps
- [ ] Configurer les secrets GitHub pour le futur déploiement

---

### 1.8 — Setup de l'app Ionic/Capacitor

- [ ] Configurer `apps/mobile` avec Ionic 8 + Angular + Standalone Components
- [ ] Ajouter Capacitor 6 à l'app mobile
- [ ] Configurer les plugins Capacitor essentiels :
  - `@capacitor/camera` — Scan ordonnance / photo livraison
  - `@capacitor/geolocation` — Pharmacies proches / tracking GPS livreur
  - `@capacitor/push-notifications` — Notifications FCM
  - `@capacitor/keyboard` — Clavier mobile
  - `@capacitor/status-bar` — Barre d'état
  - `@capacitor/splash-screen` — Splash screen
  - `@capacitor/preferences` — Stockage local (tokens)
- [ ] Configurer deux builds Capacitor (Client + Livreur) pour les stores :
  - `fr.livrasante.client` → "LivraSanté"
  - `fr.livrasante.livreur` → "LivraSanté Livreur"
- [ ] Configurer le thème de base Ionic (couleurs LivraSanté) :
  ```scss
  --ion-color-primary: #1B7A4A;
  --ion-color-secondary: #2563EB;
  --ion-color-tertiary: #F59E0B;
  ```
- [ ] Vérifier le build Android et iOS au moins une fois

---

## ✅ Critères de validation (Definition of Done)

- [ ] `nx serve api` → L'API démarre sur le port 3000 sans erreur
- [ ] `nx serve mobile` → L'app mobile (client + livreur) se lance dans le navigateur
- [ ] `nx serve dashboard` → Le dashboard (pharmacie + admin) se lance dans le navigateur
- [ ] `docker-compose up` → PostgreSQL, Redis, MinIO démarrent
- [ ] `npx prisma migrate dev` → Les tables sont créées
- [ ] `npx prisma db seed` → Les données de test sont insérées
- [ ] `POST /auth/register` → Crée un utilisateur
- [ ] `POST /auth/login` → Retourne un JWT valide
- [ ] `POST /upload/ordonnance` → Upload un fichier avec succès
- [ ] Swagger UI accessible sur `http://localhost:3000/api/docs`
- [ ] Le CI GitHub Actions passe au vert

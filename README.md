# LivraSanté

Plateforme de livraison de produits de santé (pharmacie) avec commande en ligne, gestion des ordonnances et suivi en temps réel.

## Architecture

Monorepo [Nx](https://nx.dev) avec 3 applications et 4 librairies partagées :

```
apps/
  api/           NestJS 11 — Backend REST + WebSocket
  dashboard/     Angular 21 — Interface Pharmacie + Admin
  mobile/        Angular 21 + Ionic + Capacitor — App Client + Livreur
libs/
  shared/models/      Interfaces TypeScript
  shared/utils/       Fonctions utilitaires
  shared/constants/   Enums et constantes
  ui/                 Composants Angular partagés
```

## Stack technique

| Couche            | Technologie                        |
| ----------------- | ---------------------------------- |
| Backend           | NestJS 11, Prisma 7, PostgreSQL 16 |
| Auth              | Vizyo Auth (externe)               |
| Frontend web      | Angular 21 (standalone components) |
| Frontend mobile   | Angular 21 + Ionic 8 + Capacitor 6 |
| Stockage fichiers | S3 compatible (MinIO en dev)       |
| Cache / Queue     | Redis 7                            |
| Temps réel        | Socket.io                          |
| Monorepo          | Nx 22                              |

## Prérequis

- **Node.js** 22+
- **Docker Desktop** (pour PostgreSQL, Redis, MinIO)
- **npm** (inclus avec Node.js)

## Installation rapide

```bash
# 1. Cloner le projet
git clone <url-du-repo>
cd livrasante

# 2. Lancer le setup automatique
bash scripts/setup.sh
```

Le script `setup.sh` effectue :

1. Vérification des prérequis (Node.js, Docker)
2. Copie de `.env.example` vers `.env` si nécessaire
3. Installation des dépendances (`npm ci`)
4. Démarrage des services Docker (PostgreSQL, Redis, MinIO)
5. Migration de la base de données
6. Insertion des données de test (seed)

## Installation manuelle

```bash
# Installer les dépendances
npm ci

# Copier le fichier d'environnement
cp .env.example .env

# Démarrer les services Docker
docker compose up -d

# Générer le client Prisma
npx prisma generate

# Appliquer les migrations
npx prisma migrate deploy

# Insérer les données de test
npx prisma db seed
```

## Lancer les applications

```bash
# API (port 3000)
npx nx serve api

# Dashboard Pharmacie + Admin (port 4200)
npx nx serve dashboard

# App mobile Client + Livreur (port 4201)
npx nx serve mobile
```

## Services Docker

| Service       | Port | Accès                                      |
| ------------- | ---- | ------------------------------------------ |
| PostgreSQL    | 5433 | `localhost:5433`                           |
| Redis         | 6379 | `localhost:6379`                           |
| MinIO API     | 9000 | `localhost:9000`                           |
| MinIO Console | 9001 | `localhost:9001` (minioadmin / minioadmin) |

> **Note :** PostgreSQL utilise le port **5433** pour éviter un conflit avec une instance PostgreSQL native sur le port 5432.

## Comptes de test

| Role      | Email                | Mot de passe   |
| --------- | -------------------- | -------------- |
| Admin     | admin@livrasante.fr  | AdminAdmin123! |
| Client    | test-new@example.com | ClientTest123! |
| Pharmacie | pharma@test.fr       | PharmaTest123! |
| Livreur   | livreur@test.fr      | DriverTest123! |

## API Documentation

Swagger UI disponible sur : **http://localhost:3000/api/docs**

## Variables d'environnement

Voir `.env.example` pour la liste complète. Variables principales :

| Variable                | Description                    |
| ----------------------- | ------------------------------ |
| `DATABASE_URL`          | URL de connexion PostgreSQL    |
| `VIZYO_AUTH_URL`        | URL de l'API Vizyo Auth        |
| `VIZYO_AUTH_APP_ID`     | ID de l'application Vizyo Auth |
| `VIZYO_AUTH_APP_SECRET` | Secret HMAC Vizyo Auth         |
| `S3_ENDPOINT`           | Endpoint S3/MinIO              |
| `S3_ACCESS_KEY`         | Clé d'accès S3                 |
| `S3_SECRET_KEY`         | Clé secrète S3                 |

## Commandes utiles

```bash
# Build de toutes les applications
npx nx run-many -t build

# Lint
npx nx run-many -t lint

# Tests
npx nx run-many -t test

# Graphe de dépendances Nx
npx nx graph

# Prisma Studio (interface visuelle pour la BDD)
npx prisma studio

# Reset complet de la base
npx prisma migrate reset
```

## CI/CD

Le pipeline GitHub Actions (`.github/workflows/ci.yml`) exécute 4 jobs en parallèle sur chaque push/PR :

1. **Lint** — ESLint sur les projets affectés
2. **Type-check** — Vérification TypeScript (`tsc --noEmit`)
3. **Tests** — Tests unitaires Vitest
4. **Build** — Build de production des apps affectées

### Secrets GitHub à configurer

| Secret                  | Description                                | Requis    |
| ----------------------- | ------------------------------------------ | --------- |
| `NX_CLOUD_ACCESS_TOKEN` | Token Nx Cloud (cache distant)             | Optionnel |
| `DATABASE_URL`          | URL PostgreSQL (pour les tests E2E futurs) | Futur     |
| `VIZYO_AUTH_URL`        | URL Vizyo Auth                             | Futur     |
| `VIZYO_AUTH_APP_ID`     | App ID Vizyo Auth                          | Futur     |
| `VIZYO_AUTH_APP_SECRET` | Secret HMAC Vizyo Auth                     | Futur     |

## Build Docker (API)

```bash
# Build de l'image Docker
docker build -f Dockerfile.api -t livrasante-api .

# Lancer le conteneur
docker run -p 3000:3000 --env-file .env livrasante-api
```

## Structure de la base de données

Voir `prisma/schema.prisma` pour le schéma complet. Modèles principaux :

- **User** — Utilisateurs (tous rôles), liés à Vizyo Auth via `vizgoAuthId`
- **Client** — Profil client (adresses, documents santé)
- **Pharmacy** — Profil pharmacie (SIRET, catalogue, horaires)
- **Driver** — Profil livreur (KYC, véhicule, disponibilité)
- **Order** — Commandes (state machine avec 9 statuts)
- **Product** — Catalogue produits par pharmacie
- **Message** — Chat en temps réel par commande
- **Payment** — Paiements Stripe

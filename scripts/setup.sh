#!/usr/bin/env bash
set -euo pipefail

# ─── LivraSanté — Script de setup développement ─────────────────
# Usage : bash scripts/setup.sh
# Prérequis : Docker, Node.js 22+, npm

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

cd "$ROOT_DIR"

# Couleurs
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

info()  { echo -e "${GREEN}[INFO]${NC} $1"; }
warn()  { echo -e "${YELLOW}[WARN]${NC} $1"; }
error() { echo -e "${RED}[ERROR]${NC} $1"; exit 1; }

# ─── 1. Vérification des prérequis ──────────────────────────────

info "Vérification des prérequis..."

command -v docker >/dev/null 2>&1 || error "Docker n'est pas installé. Installez Docker Desktop : https://www.docker.com/products/docker-desktop/"
command -v node >/dev/null 2>&1 || error "Node.js n'est pas installé. Installez Node.js 22+ : https://nodejs.org/"
command -v npm >/dev/null 2>&1 || error "npm n'est pas installé."

NODE_VERSION=$(node -v | sed 's/v//' | cut -d. -f1)
if [ "$NODE_VERSION" -lt 22 ]; then
  error "Node.js 22+ requis (version actuelle : $(node -v))"
fi

info "Node.js $(node -v) | npm $(npm -v) | Docker $(docker --version | cut -d' ' -f3 | tr -d ',')"

# ─── 2. Fichier .env ────────────────────────────────────────────

if [ ! -f .env ]; then
  warn "Fichier .env non trouvé — copie de .env.example"
  cp .env.example .env
  info "Fichier .env créé. Modifiez les valeurs si nécessaire."
else
  info "Fichier .env existant détecté."
fi

# ─── 3. Installation des dépendances ────────────────────────────

info "Installation des dépendances npm..."
npm ci

# ─── 4. Démarrage des services Docker ───────────────────────────

info "Démarrage des services Docker (PostgreSQL, Redis, MinIO)..."
docker compose up -d

info "Attente que PostgreSQL soit prêt..."
MAX_RETRIES=30
RETRY=0
until docker compose exec -T postgres pg_isready -U livrasante -d livrasante >/dev/null 2>&1; do
  RETRY=$((RETRY + 1))
  if [ "$RETRY" -ge "$MAX_RETRIES" ]; then
    error "PostgreSQL n'est pas prêt après ${MAX_RETRIES}s"
  fi
  sleep 1
done
info "PostgreSQL est prêt."

# ─── 5. Génération du client Prisma ─────────────────────────────

info "Génération du client Prisma..."
npx prisma generate

# ─── 6. Migration de la base de données ─────────────────────────

info "Application des migrations Prisma..."
npx prisma migrate deploy

# ─── 7. Seed (données de test) ──────────────────────────────────

info "Insertion des données de test (seed)..."
npx prisma db seed

# ─── 8. Résumé ──────────────────────────────────────────────────

echo ""
info "=========================================="
info "  LivraSanté — Setup terminé !"
info "=========================================="
echo ""
echo "  Services Docker :"
echo "    PostgreSQL : localhost:5433"
echo "    Redis      : localhost:6379"
echo "    MinIO API  : localhost:9000"
echo "    MinIO Web  : localhost:9001 (minioadmin/minioadmin)"
echo ""
echo "  Comptes de test :"
echo "    Admin     : admin@livrasante.fr / Admin123!"
echo "    Client    : test-new@example.com / Client123!"
echo "    Pharmacie : pharma@test.fr / Pharma123!"
echo "    Livreur   : livreur@test.fr / Driver123!"
echo ""
echo "  Commandes utiles :"
echo "    npx nx serve api        — Démarrer l'API (port 3000)"
echo "    npx nx serve dashboard  — Démarrer le dashboard (port 4200)"
echo "    npx nx serve mobile     — Démarrer l'app mobile (port 4201)"
echo "    Swagger : http://localhost:3000/api/docs"
echo ""

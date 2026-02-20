# Phase 5 — Dashboard : Module Admin

> **Durée estimée :** 2-3 semaines
> **Priorité :** 🟡 Important — Nécessaire pour opérer le service
> **Statut :** ⬜ Non commencé
> **Dépend de :** Phase 1 à 4 (toutes les entités existent)
> **Application :** `apps/dashboard` (rôle ADMIN)

---

## 🎯 Objectifs

Développer le module admin du dashboard web `apps/dashboard` (partagé avec le module Pharmacie — voir Phase 3). Le login est commun, le routing redirige vers `/admin/` après authentification si le rôle est `ADMIN`. Le layout (sidebar + header + zone principale) est partagé mais les liens de la sidebar changent selon le rôle. Ce module couvre : validation des pharmacies et livreurs, suivi des commandes, gestion des litiges, paramétrage des tarifs et visualisation des KPIs.

---

## 📋 Tâches détaillées

### 5.1 — Architecture & Layout

- [ ] Module admin dans `apps/dashboard` (même codebase que le module Pharmacie — Phase 3)
- [ ] Layout partagé avec le module Pharmacie (sidebar + header + zone principale)
- [ ] Login partagé : après authentification, l'API retourne le `role` dans le JWT → redirection vers `/admin/dashboard`
- [ ] Routing (rôle ADMIN, lazy-loaded — le code pharmacie n'est jamais chargé) :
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
- [ ] Guard : rôle `ADMIN` exclusivement
- [ ] Design responsive (desktop + tablette)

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

**Stocker en base (table key/value), charger en cache Redis, historiser les changements.**

---

### 5.9 — Backend AdminModule

- [ ] Guard `@Roles('ADMIN')` sur l'ensemble du module
- [ ] Dashboard stats avec requêtes SQL agrégées (pas de boucles JS)
- [ ] Notifications aux utilisateurs lors des actions admin
- [ ] **Audit log** : chaque action admin tracée (adminId, action, target, timestamp)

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
5. **Documents KYC** — Visualisation via signed URLs courte durée uniquement, pas de téléchargement.

# Test Flow — Phase 2 : Module Client

Guide de test manuel pour valider le parcours client complet.

---

## Prérequis

```bash
# 1. Démarrer les services Docker
docker compose up -d          # PostgreSQL (5433), Redis (6379), MinIO (9000)

# 2. Appliquer les migrations + seed
npx prisma db push --schema=prisma/schema.prisma
npx prisma db seed --schema=prisma/schema.prisma

# 3. Lancer l'API
npx nx serve api              # http://localhost:3000

# 4. Lancer l'app mobile (web)
npx nx serve mobile           # http://localhost:4201
```

Vérifier que le Swagger est accessible : http://localhost:3000/api/docs

---

## Comptes de test (seed)

| Rôle      | Email                | Mot de passe   |
| --------- | -------------------- | -------------- |
| Admin     | admin@livrasante.fr  | AdminAdmin123! |
| Client    | test-new@example.com | ClientTest123! |
| Pharmacie | pharma@test.fr       | PharmaTest123! |
| Livreur   | livreur@test.fr      | DriverTest123! |

---

## Flow 1 : Inscription + Connexion

### 1.1 — Inscription d'un nouveau client

1. Ouvrir http://localhost:4201
2. Page Welcome → cliquer **"Je suis client"**
3. Page Login → cliquer **"Créer un compte"**
4. Remplir le formulaire :
   - Nom affiché : `Test Client`
   - Email : `test-new@example.com`
   - Mot de passe : `TestClient123!`
   - Confirmation : `TestClient123!`
   - Prénom : `Jean`
   - Nom : `Dupont`
   - Téléphone : `0612345678`
5. Cliquer **"S'inscrire"**
6. **Résultat attendu** : message de succès, redirection vers login

### 1.2 — Connexion

1. Page Login, entrer : `test-new@example.com` / `TestClient123!`
2. (Ou utiliser le compte seed : `test-new@example.com` / `ClientTest123!`)
3. **Résultat attendu** : redirection vers `/client/home`

### 1.3 — Déconnexion

1. Aller dans `/client/profile`
2. Cliquer **"Se déconnecter"**
3. **Résultat attendu** : redirection vers `/auth/client/login`

---

## Flow 2 : Profil & Adresses

### 2.1 — Consulter le profil

1. Se connecter avec `test-new@example.com` / `ClientTest123!`
2. Aller dans l'onglet **Profil** (`/client/profile`)
3. **Résultat attendu** : infos personnelles affichées

### 2.2 — Ajouter une adresse

1. Sur la page Profil, section Adresses
2. Cliquer **"Ajouter une adresse"**
3. Remplir :
   - Label : `Maison`
   - Rue : `15 rue de la République`
   - Ville : `Toulouse`
   - Code postal : `31000`
4. Valider
5. **Résultat attendu** : adresse ajoutée à la liste

### 2.3 — Modifier / supprimer une adresse

1. Cliquer sur une adresse existante
2. Modifier le label ou supprimer
3. **Résultat attendu** : mise à jour immédiate

---

## Flow 3 : Navigation pharmacies

### 3.1 — Page d'accueil

1. Aller sur `/client/home`
2. **Résultat attendu** : liste des pharmacies (seed)
3. Si géolocalisation demandée, accepter ou refuser (fallback prévu)

### 3.2 — Fiche pharmacie

1. Cliquer sur une pharmacie dans la liste
2. **Résultat attendu** : détail pharmacie + catalogue produits
3. Vérifier les filtres par catégorie
4. Ajouter un produit au panier

---

## Flow 4 : Commande sans ordonnance

### 4.1 — Créer une commande

1. Depuis la fiche pharmacie, cliquer **"Commander"** (ou aller sur `/client/order/new`)
2. **Étape Type** : choisir **"Sans ordonnance"** → Continuer
3. **Étape Pharmacie** : vérifier la pharmacie sélectionnée → Continuer
4. **Étape Produits** : vérifier le panier (ou ajouter des produits) → Continuer
5. **Étape Adresse** : sélectionner une adresse → vérifier les frais de livraison → Continuer
6. **Étape Récapitulatif** : vérifier le total → **"Confirmer la commande"**
7. **Étape Paiement** : Stripe Elements s'affiche

### 4.2 — Payer avec Stripe (mode test)

#### Cartes de test Stripe

| Scénario                       | Numéro de carte       | Expiration                                 | CVC                            |
| ------------------------------ | --------------------- | ------------------------------------------ | ------------------------------ |
| **Paiement réussi**            | `4242 4242 4242 4242` | N'importe quelle date future (ex: `12/30`) | N'importe quel CVC (ex: `123`) |
| **Paiement refusé**            | `4000 0000 0000 0002` | Idem                                       | Idem                           |
| **Authentification 3D Secure** | `4000 0025 0000 3155` | Idem                                       | Idem                           |
| **Fonds insuffisants**         | `4000 0000 0000 9995` | Idem                                       | Idem                           |
| **Carte expirée**              | `4000 0000 0000 0069` | Idem                                       | Idem                           |

**Pour un test rapide :** utiliser `4242 4242 4242 4242` + date future + CVC quelconque.

1. Entrer la carte `4242 4242 4242 4242`
2. Expiration : `12/30`, CVC : `123`
3. Cliquer **"Payer X,XX €"**
4. **Résultat attendu** : paiement accepté, redirection vers le détail de commande

### 4.3 — Tester un paiement refusé

1. Refaire une commande
2. Utiliser la carte `4000 0000 0000 0002`
3. **Résultat attendu** : message d'erreur "Votre carte a été refusée"

---

## Flow 5 : Commande avec ordonnance

### 5.1 — Upload ordonnance

1. Nouvelle commande → **"Avec ordonnance"**
2. Cliquer sur la zone d'upload
3. Sélectionner une image (JPEG/PNG) ou un PDF
4. **Résultat attendu** : "Ordonnance envoyée" avec checkmark vert
5. Continuer le flow normalement

### 5.2 — Questionnaire de santé

1. À l'étape Questionnaire, remplir :
   - Allergies : `Pénicilline`
   - Traitements en cours : `Doliprane 1g`
   - Enceinte : décoché
   - Antécédents : vide
2. **Résultat attendu** : données incluses dans la commande

### 5.3 — Paiement avec capture manuelle

Pour les commandes avec ordonnance, le backend crée un PaymentIntent avec `capture_method: manual`. Le paiement n'est capturé qu'après validation par la pharmacie. En mode test, le flow est identique côté client.

---

## Flow 6 : Suivi de commande

### 6.1 — Détail commande

1. Après une commande réussie, vérifier la page `/client/order/:id`
2. **Résultat attendu** :
   - Stepper avec le statut actuel (CREATED ou PENDING_PHARMACY)
   - Infos pharmacie, adresse, montant
   - Bouton d'annulation visible

### 6.2 — Annulation

1. Sur le détail d'une commande au statut CREATED ou PENDING_PHARMACY
2. Cliquer **"Annuler la commande"**
3. **Résultat attendu** : commande passe au statut CANCELLED

### 6.3 — Simuler un changement de statut (via Swagger)

Pour tester le suivi temps réel sans avoir le module pharmacie/livreur :

1. Ouvrir Swagger : http://localhost:3000/api/docs
2. S'authentifier avec le token du pharmacien (`pharma@test.fr`)
3. Utiliser `PATCH /api/v1/orders/:id` (ou directement en base)
4. Changer le statut progressivement : PENDING_PHARMACY → ACCEPTED → READY → DRIVER_ASSIGNED → PICKED_UP → IN_DELIVERY → DELIVERED
5. **Résultat attendu** : le stepper se met à jour en temps réel via WebSocket

> **Note** : L'endpoint `updateStatus` est interne au service. Pour simuler, modifier directement en base via Prisma Studio :
>
> ```bash
> npx prisma studio --schema=prisma/schema.prisma
> ```
>
> Puis modifier le champ `status` de la commande.

---

## Flow 7 : Chat

### 7.1 — Envoyer un message

1. Depuis le détail d'une commande, cliquer **"Conversation"**
2. Taper un message et envoyer
3. **Résultat attendu** : message affiché dans la bulle (côté droit = "mine")

### 7.2 — Temps réel (2 onglets)

1. Ouvrir 2 onglets navigateur
2. Onglet 1 : connecté en tant que client
3. Onglet 2 : simuler un autre utilisateur (pharma) en envoyant un message via Swagger POST `/api/v1/orders/:id/messages`
4. **Résultat attendu** : le message apparaît en temps réel dans l'onglet du client

---

## Flow 8 : Historique & Reorder

### 8.1 — Historique

1. Aller sur `/client/orders`
2. **Résultat attendu** : liste des commandes avec filtres (Toutes, En cours, Terminées, Annulées)

### 8.2 — Re-commander

1. Sur une commande terminée (DELIVERED), cliquer **"Re-commander"**
2. **Résultat attendu** : nouvelle commande créée avec les mêmes items/pharmacie/adresse

---

## Flow 9 : Notation du livreur

### 9.1 — Noter après livraison

1. Sur une commande au statut DELIVERED (simulée via Prisma Studio)
2. Cliquer **"Noter le livreur"**
3. Sélectionner 4 étoiles
4. Ajouter un commentaire : `Livraison rapide !`
5. Cliquer **"Envoyer"**
6. **Résultat attendu** : modal se ferme, bouton de notation disparaît

---

## Flow 10 : Notifications push

Les notifications push ne fonctionnent que sur **appareil natif** (Android/iOS), pas en mode web.

### En mode web (dev)

- Les notifications sont loguées côté serveur (`[DEV] Push → userId: "titre"`)
- Le `PushNotificationService` ne s'initialise pas (`!Capacitor.isNativePlatform()`)

### Pour tester sur Android

```bash
# Builder l'app Android
npx nx build mobile
npx cap sync android
npx cap open android     # Ouvre Android Studio
```

Puis lancer sur un émulateur ou appareil réel.

---

## Vérifications rapides via API (Swagger)

| Test          | Méthode | URL                                                 | Auth                |
| ------------- | ------- | --------------------------------------------------- | ------------------- |
| Profil client | GET     | `/api/v1/clients/me`                                | Bearer token client |
| Adresses      | GET     | `/api/v1/clients/me/addresses`                      | Bearer token client |
| Pharmacies    | GET     | `/api/v1/pharmacies?lat=43.6&lng=1.44&radius=10000` | Bearer token        |
| Commandes     | GET     | `/api/v1/orders`                                    | Bearer token client |
| Messages      | GET     | `/api/v1/orders/:id/messages`                       | Bearer token        |

---

## Checklist de validation Phase 2

- [ ] Inscription client fonctionne
- [ ] Connexion / déconnexion fonctionne
- [ ] Profil : infos affichées, adresses CRUD
- [ ] Page d'accueil : pharmacies listées
- [ ] Fiche pharmacie : détail + catalogue
- [ ] Commande sans ordonnance : flow complet
- [ ] Commande avec ordonnance : upload + questionnaire
- [ ] Paiement Stripe : carte test acceptée
- [ ] Paiement Stripe : carte test refusée → erreur
- [ ] Détail commande : stepper affiché
- [ ] Annulation de commande
- [ ] Chat : envoi et réception de messages
- [ ] Historique des commandes avec filtres
- [ ] Re-commande
- [ ] Notation du livreur (après DELIVERED)
- [ ] Build API : `npx nx build api` ✅
- [ ] Build Mobile : `npx nx build mobile` ✅
- [ ] Lint : aucune erreur

# LivraSanté — Design System

> Ce fichier est la référence unique pour le design de toutes les applications LivraSanté.
> À relire AVANT toute intervention frontend.

---

## 1. Couleurs

### 1.1 Primary — Vert Pharmacie

| Token               | Hex       | Usage                                  |
| ------------------- | --------- | -------------------------------------- |
| `--ls-primary-50`   | `#ECFDF5` | Fond subtil, hover léger               |
| `--ls-primary-100`  | `#D1FAE5` | Fond de badge success, accent léger    |
| `--ls-primary-200`  | `#A7F3D0` | Bordure active, highlight              |
| `--ls-primary-300`  | `#6EE7B7` | Icône secondaire                       |
| `--ls-primary-400`  | `#34D399` | Fin du gradient CTA (émeraude)         |
| `--ls-primary-500`  | `#1B7A4A` | **Couleur principale** — icônes, titres, navigation |
| `--ls-primary-600`  | `#186B41` | Hover sur primary                      |
| `--ls-primary-700`  | `#14532D` | Texte emphasis sur fond clair          |
| `--ls-primary-800`  | `#0F3D22` | Texte fort                             |
| `--ls-primary-900`  | `#0A2616` | Fond très sombre (rare)                |

### 1.2 Gradient CTA

```css
--ls-gradient-cta: linear-gradient(135deg, #1B7A4A, #10B981);
--ls-gradient-cta-hover: linear-gradient(135deg, #186B41, #0D9668);
```

Utilisé **uniquement** pour les boutons d'action principaux : "Commencer", "Se connecter", "Commander", "Valider".

### 1.3 Secondary — Bleu

| Token                | Hex       | Usage                          |
| -------------------- | --------- | ------------------------------ |
| `--ls-secondary-50`  | `#EFF6FF` | Fond info banner               |
| `--ls-secondary-100` | `#DBEAFE` | Badge info                     |
| `--ls-secondary-500` | `#2563EB` | Liens, icônes info, livraison  |
| `--ls-secondary-600` | `#1D4ED8` | Hover bleu                     |
| `--ls-secondary-700` | `#1E40AF` | Texte emphasis bleu            |

### 1.4 Tertiary — Ambre

| Token                | Hex       | Usage              |
| -------------------- | --------- | ------------------ |
| `--ls-tertiary-50`   | `#FFFBEB` | Fond warning       |
| `--ls-tertiary-100`  | `#FEF3C7` | Badge warning      |
| `--ls-tertiary-500`  | `#F59E0B` | Icône warning      |
| `--ls-tertiary-600`  | `#D97706` | Texte warning      |

### 1.5 Neutres

| Token            | Hex       | Usage                                    |
| ---------------- | --------- | ---------------------------------------- |
| `--ls-gray-50`   | `#FAFBFC` | Fond de page secondaire                  |
| `--ls-gray-100`  | `#F3F4F6` | Fond de carte, input inactif             |
| `--ls-gray-200`  | `#E5E7EB` | Bordure, divider                         |
| `--ls-gray-300`  | `#D1D5DB` | Bordure active, placeholder léger        |
| `--ls-gray-400`  | `#9CA3AF` | Placeholder texte                        |
| `--ls-gray-500`  | `#6B7280` | Texte secondaire                         |
| `--ls-gray-600`  | `#4B5563` | Texte corps                              |
| `--ls-gray-700`  | `#374151` | Texte emphasis                           |
| `--ls-gray-800`  | `#1F2937` | Titres                                   |
| `--ls-gray-900`  | `#111827` | Texte maximum contrast                   |

### 1.6 Sémantiques

| Token            | Hex       | Usage                  |
| ---------------- | --------- | ---------------------- |
| `--ls-success`   | `#16A34A` | Validé, livré, actif   |
| `--ls-warning`   | `#F59E0B` | Attention, en attente  |
| `--ls-danger`    | `#DC2626` | Erreur, annulé, suppr. |
| `--ls-info`      | `#2563EB` | Information            |

### 1.7 Surfaces

| Token                   | Valeur    | Usage                    |
| ----------------------- | --------- | ------------------------ |
| `--ls-surface-primary`  | `#FFFFFF` | Fond principal           |
| `--ls-surface-secondary`| `#FAFBFC` | Fond secondaire (page)   |
| `--ls-surface-elevated` | `#FFFFFF` | Carte avec shadow        |

---

## 2. Typographie

### 2.1 Police

```css
--ls-font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
```

### 2.2 Échelle

| Token           | Taille | Line-height | Usage                          |
| --------------- | ------ | ----------- | ------------------------------ |
| `--ls-text-xs`  | 12px   | 16px        | Badges, labels mineurs         |
| `--ls-text-sm`  | 13px   | 18px        | Sous-labels, métadonnées       |
| `--ls-text-base`| 15px   | 22px        | Corps de texte, inputs         |
| `--ls-text-lg`  | 17px   | 24px        | Sous-titres                    |
| `--ls-text-xl`  | 20px   | 28px        | Titres de section              |
| `--ls-text-2xl` | 24px   | 32px        | Titres de page                 |
| `--ls-text-3xl` | 30px   | 36px        | Titres hero                    |
| `--ls-text-4xl` | 36px   | 40px        | Splash, welcome                |

### 2.3 Poids

| Token                | Valeur | Usage                        |
| -------------------- | ------ | ---------------------------- |
| `--ls-font-normal`   | 400    | Corps, descriptions          |
| `--ls-font-medium`   | 500    | Labels, sous-titres          |
| `--ls-font-semibold` | 600    | Boutons, titres de section   |
| `--ls-font-bold`     | 700    | Titres de page, nombres      |
| `--ls-font-extrabold`| 800    | Logo, hero title             |

---

## 3. Espacements

Base de 4px. Tokens : `--ls-space-{n}`.

| Token           | Valeur | Usage courant                      |
| --------------- | ------ | ---------------------------------- |
| `--ls-space-0`  | 0px    | Reset                              |
| `--ls-space-1`  | 4px    | Gap serré, padding interne badge   |
| `--ls-space-2`  | 8px    | Gap entre icône et texte           |
| `--ls-space-3`  | 12px   | Padding interne compact            |
| `--ls-space-4`  | 16px   | Padding standard, gap de liste     |
| `--ls-space-5`  | 20px   | Padding de carte                   |
| `--ls-space-6`  | 24px   | Marge entre sections               |
| `--ls-space-7`  | 28px   | Espace confortable                 |
| `--ls-space-8`  | 32px   | Grande marge                       |
| `--ls-space-10` | 40px   | Espace large                       |
| `--ls-space-12` | 48px   | Séparation majeure                 |
| `--ls-space-16` | 64px   | Séparation pleine page             |

---

## 4. Border Radius

| Token              | Valeur  | Usage                              |
| ------------------ | ------- | ---------------------------------- |
| `--ls-radius-sm`   | 8px     | Petits boutons, badges             |
| `--ls-radius-md`   | 12px    | Inputs, chips, cartes compactes    |
| `--ls-radius-lg`   | 16px    | Cartes, sections                   |
| `--ls-radius-xl`   | 20px    | Boutons CTA, modales               |
| `--ls-radius-2xl`  | 24px    | Containers arrondis                |
| `--ls-radius-full` | 9999px  | Cercles, pills, avatars            |

---

## 5. Shadows

| Token              | Valeur                                                                    | Usage                 |
| ------------------ | ------------------------------------------------------------------------- | --------------------- |
| `--ls-shadow-sm`   | `0 1px 2px rgba(0, 0, 0, 0.05)`                                          | Inputs, badges        |
| `--ls-shadow-md`   | `0 4px 6px -1px rgba(0, 0, 0, 0.07), 0 2px 4px -2px rgba(0, 0, 0, 0.05)` | Cartes               |
| `--ls-shadow-lg`   | `0 10px 15px -3px rgba(0, 0, 0, 0.08), 0 4px 6px -4px rgba(0, 0, 0, 0.04)` | Cartes élevées, modales |
| `--ls-shadow-xl`   | `0 20px 25px -5px rgba(0, 0, 0, 0.08), 0 8px 10px -6px rgba(0, 0, 0, 0.04)` | Dropdowns, popovers |
| `--ls-shadow-card` | `0 2px 8px rgba(27, 122, 74, 0.06)`                                       | Cartes avec teinte verte |

---

## 6. Transitions

| Token                    | Valeur                                    | Usage                |
| ------------------------ | ----------------------------------------- | -------------------- |
| `--ls-transition-fast`   | `150ms ease-out`                          | Hover, focus         |
| `--ls-transition-normal` | `250ms ease-out`                          | Ouverture, slide     |
| `--ls-transition-slow`   | `350ms ease-out`                          | Modales, pages       |
| `--ls-transition-spring` | `400ms cubic-bezier(0.34, 1.56, 0.64, 1)` | Bounce, scale       |

---

## 7. Animations

| Nom           | Effet                      | Durée  | Usage                          |
| ------------- | -------------------------- | ------ | ------------------------------ |
| `fadeIn`      | Opacité 0 → 1             | 400ms  | Apparition générale            |
| `fadeInUp`    | Opacité + translate Y 20px | 500ms  | Entrée de contenu principal    |
| `slideUp`     | Translate Y 100% → 0      | 300ms  | Bottom sheets, modales         |
| `scaleIn`     | Scale 0.8 → 1 + opacité   | 300ms  | Boutons, badges                |
| `pulse`       | Scale 1 → 1.05 → 1        | 2000ms | Indicateurs actifs, GPS        |

---

## 8. Composants UI

### 8.1 LsButton (`app-ls-button`)

| Variant     | Background                  | Texte     | Bordure    |
| ----------- | --------------------------- | --------- | ---------- |
| `primary`   | Gradient vert → émeraude    | Blanc     | Aucune     |
| `secondary` | `--ls-gray-100`             | `--ls-gray-800` | Aucune |
| `outline`   | Transparent                 | `--ls-primary-500` | 1.5px primary |
| `ghost`     | Transparent                 | `--ls-primary-500` | Aucune |
| `danger`    | `--ls-danger`               | Blanc     | Aucune     |

**Tailles :** sm (36px), md (44px), lg (54px).
**Loading :** Spinner blanc remplace le texte.
**Expand :** `block` (pleine largeur) ou `inline`.

### 8.2 LsInput (`app-ls-input`)

- Hauteur : 52px, radius 14px
- Fond : `--ls-gray-100`, bordure 1.5px `--ls-gray-200`
- Focus : bordure `--ls-primary-500` + box-shadow vert subtil
- Erreur : bordure `--ls-danger` + box-shadow rouge subtil
- Supporte `ControlValueAccessor` pour Reactive Forms

### 8.3 LsCard (`app-ls-card`)

| Variant    | Style                                         |
| ---------- | --------------------------------------------- |
| `default`  | Fond blanc, `--ls-shadow-md`, radius 16px     |
| `elevated` | Fond blanc, `--ls-shadow-lg`, radius 16px     |
| `outlined` | Fond blanc, bordure `--ls-gray-200`, radius 16px |
| `accent`   | + bordure gauche 4px `--ls-primary-500`       |

**Clickable :** `scale(0.98)` au tap, curseur pointer.

### 8.4 LsStatusBadge (`app-ls-status-badge`)

| Statut            | Fond             | Texte            | Icône |
| ----------------- | ---------------- | ---------------- | ----- |
| PENDING_PHARMACY  | `--ls-tertiary-50` | `--ls-tertiary-600` | hourglass |
| ACCEPTED          | `--ls-secondary-50` | `--ls-secondary-600` | checkmark |
| READY             | `--ls-primary-50` | `--ls-primary-600` | bag-check |
| DRIVER_ASSIGNED   | `--ls-secondary-50` | `--ls-secondary-600` | bicycle |
| PICKED_UP         | `--ls-secondary-50` | `--ls-secondary-700` | car |
| IN_DELIVERY       | `--ls-info` bg light | `--ls-info` | navigate |
| DELIVERED         | `--ls-primary-100` | `--ls-success` | checkmark-circle |
| CANCELLED         | `danger-50`       | `--ls-danger`    | close-circle |
| REFUSED           | `danger-50`       | `--ls-danger`    | close-circle |

### 8.5 Autres composants

- **LsGradientHeader** : fond dégradé configurable, safe-area-top, wave SVG optionnelle
- **LsEmptyState** : illustration + titre + message + CTA, centré
- **LsSection** : carte blanche avec titre + icône + contenu projeté, action optionnelle

---

## 9. Icônes & Illustrations

### 9.1 Système d'icônes (`ui-icon`)

- **Emplacement** : `libs/ui/src/lib/icons/`
- **Sélecteur** : `<ui-icon name="pharmacy" size="md">`
- **Tailles** : sm (16px), md (24px), lg (32px), xl (48px)
- **Catégories** : pharmacy, delivery, medical, general
- Ionicons reste pour les icônes système Ionic (tabs, toolbar, navigation)
- `ui-icon` couvre les icônes métier spécifiques à LivraSanté

### 9.2 Illustrations (`ui-illustration`)

- **Emplacement** : `libs/ui/src/lib/illustrations/`
- **Sélecteur** : `<ui-illustration name="welcome" size="lg">`
- SVG inline thématisés avec couleurs du design system
- 5 illustrations de base : welcome, auth, empty-orders, empty-pharmacies, success

---

## 10. Patterns de mise en page

### 10.1 Page mobile standard

```
┌─────────────────────────┐
│  ion-header + toolbar   │  ← Fond blanc, titre centré ou à gauche, back button
├─────────────────────────┤
│                         │
│  ion-content            │  ← Fond --ls-surface-secondary
│    padding: 16px        │
│                         │
│  ┌───────────────────┐  │
│  │  LsSection        │  │  ← Cartes blanches avec shadow
│  │  (ou LsCard)      │  │
│  └───────────────────┘  │
│                         │
│  ┌───────────────────┐  │
│  │  Section 2        │  │
│  └───────────────────┘  │
│                         │
├─────────────────────────┤
│  ion-tab-bar            │  ← Shadow subtile au-dessus
└─────────────────────────┘
```

### 10.2 Page full-screen (détail, wizard)

```
┌─────────────────────────┐
│  ion-header             │  ← Back button + titre
├─────────────────────────┤
│                         │
│  Contenu plein écran    │  ← Pas de tab bar
│  (scroll)               │
│                         │
├─────────────────────────┤
│  Footer fixe (optionnel)│  ← CTA principal
└─────────────────────────┘
```

---

## 11. Règles de design

1. **Consistance** : toujours utiliser les tokens `--ls-*`, jamais de valeurs hardcodées
2. **Espacement** : utiliser l'échelle de 4px, pas de valeurs arbitraires
3. **Couleurs** : primary pour actions, secondary pour info, neutres pour structure
4. **Touch targets** : minimum 44px pour tout élément interactif
5. **Animations** : subtiles et fonctionnelles, jamais décoratives
6. **Accessibilité** : contraste suffisant, focus visible, labels sur tous les inputs
7. **Mobile first** : concevoir pour mobile, adapter pour tablette/desktop

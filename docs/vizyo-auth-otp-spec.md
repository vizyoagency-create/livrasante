# Vizyo Auth — Spécification OTP (Phone + SMS)

> **Document de spécification** à exécuter dans le projet Vizyo Auth pour ajouter le support de l'authentification par téléphone + OTP.
> Ce document est destiné à Claude Code pour l'implémentation dans le backend Vizyo Auth.

---

## Contexte

LivraSanté migre la connexion client de email/mot de passe vers **téléphone + code OTP** (4 chiffres, SMS). Vizyo Auth doit supporter ce nouveau mode d'authentification en plus du login email/password existant.

## Objectifs

1. Permettre l'envoi d'un code OTP par SMS à un numéro de téléphone
2. Vérifier le code OTP et retourner des tokens JWT (si l'utilisateur existe) ou un flag `isNewUser`
3. Créer automatiquement un compte utilisateur lors de la première vérification réussie
4. Rate-limiter les envois d'OTP pour éviter les abus
5. Supporter un mode dev/simulation (pas d'envoi SMS réel)

---

## 1. Nouveau modèle : `OtpVerification`

```prisma
model OtpVerification {
  id        String   @id @default(cuid())
  phone     String
  code      String   // 4 chiffres
  expiresAt DateTime
  attempts  Int      @default(0) // Nombre de tentatives de vérification
  verified  Boolean  @default(false)
  createdAt DateTime @default(now())

  @@index([phone, code])
  @@index([phone, createdAt]) // Pour le rate limiting
}
```

### Règles

- **Expiration** : 5 minutes après création (`expiresAt = now() + 5min`)
- **Tentatives max** : 5 tentatives de vérification par code
- **Nettoyage** : supprimer les OTP expirés via un cron job (toutes les heures)

---

## 2. Migration du modèle `User`

### Champ `phone`

```prisma
model User {
  // ... champs existants ...
  phone String? @unique  // Format E.164 : +33612345678
  // ...
}
```

- Le champ `phone` doit être **unique** et **indexé**
- Format **E.164** obligatoire (ex: `+33612345678`)
- Optionnel (les utilisateurs existants email/password n'ont pas forcément de téléphone)

### Migration Prisma

```sql
ALTER TABLE "User" ADD COLUMN "phone" TEXT;
CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");
```

---

## 3. Nouveaux endpoints

### `POST /v1/auth/otp/send`

**Description** : Envoie un code OTP par SMS au numéro de téléphone fourni.

**Body** :
```json
{
  "phone": "+33612345678"
}
```

**Validation** :
- `phone` : string, format E.164 (`/^\+\d{10,15}$/`), obligatoire

**Logique** :
1. Valider le format du numéro de téléphone (E.164)
2. Vérifier le rate limiting (max 3 envois par numéro / 15 minutes)
3. Générer un code aléatoire de 4 chiffres (`crypto.randomInt(1000, 9999)`)
4. Créer un enregistrement `OtpVerification` (TTL 5 min)
5. Envoyer le SMS via Twilio (ou simuler en mode dev)
6. Retourner succès

**Réponse succès** (200) :
```json
{
  "message": "Code envoyé",
  "expiresIn": 300,
  "devCode": "1234"  // UNIQUEMENT en mode dev (SMS_DEV_MODE=true)
}
```

**Réponse erreur rate limit** (429) :
```json
{
  "error": {
    "code": "OTP_RATE_LIMIT",
    "message": "Trop de tentatives. Réessayez dans X minutes."
  }
}
```

**Réponse erreur validation** (400) :
```json
{
  "error": {
    "code": "INVALID_PHONE",
    "message": "Numéro de téléphone invalide"
  }
}
```

---

### `POST /v1/auth/otp/verify`

**Description** : Vérifie le code OTP et authentifie l'utilisateur.

**Body** :
```json
{
  "phone": "+33612345678",
  "code": "1234"
}
```

**Validation** :
- `phone` : string, format E.164, obligatoire
- `code` : string, exactement 4 chiffres, obligatoire

**Logique** :
1. Chercher le dernier OTP non-expiré et non-vérifié pour ce numéro
2. Si pas trouvé → erreur "Code expiré ou invalide"
3. Incrémenter `attempts`
4. Si `attempts > 5` → marquer comme vérifié (bloqué), erreur "Trop de tentatives"
5. Si `code` ne correspond pas → erreur "Code incorrect"
6. Marquer comme `verified = true`
7. Chercher l'utilisateur par téléphone :
   - **Si trouvé** → générer tokens JWT, retourner `isNewUser: false`
   - **Si pas trouvé** → créer un nouvel utilisateur avec le téléphone, générer tokens JWT, retourner `isNewUser: true`

**Réponse succès — utilisateur existant** (200) :
```json
{
  "accessToken": "eyJ...",
  "refreshToken": "abc...",
  "expiresIn": 3600,
  "isNewUser": false
}
```

**Réponse succès — nouvel utilisateur** (200) :
```json
{
  "accessToken": "eyJ...",
  "refreshToken": "abc...",
  "expiresIn": 3600,
  "isNewUser": true
}
```

**Réponse erreur** (401) :
```json
{
  "error": {
    "code": "OTP_INVALID",
    "message": "Code incorrect"
  }
}
```

**Réponse erreur (trop de tentatives)** (429) :
```json
{
  "error": {
    "code": "OTP_MAX_ATTEMPTS",
    "message": "Trop de tentatives. Demandez un nouveau code."
  }
}
```

---

## 4. Création automatique d'utilisateur (auto-inscription)

Quand `isNewUser: true`, l'utilisateur est créé avec :

```typescript
{
  phone: "+33612345678",
  email: null,           // Sera complété lors de l'onboarding (optionnel)
  displayName: phone,    // Temporaire, mis à jour lors de l'onboarding
  emailVerified: false,
  role: "CLIENT",        // Seuls les clients peuvent s'inscrire par téléphone
}
```

L'application frontend redirigera vers une page d'onboarding pour compléter le profil (prénom, nom, email optionnel).

---

## 5. Rate Limiting

### Envoi d'OTP (`/otp/send`)

| Règle | Valeur |
|-------|--------|
| Max envois par numéro | 3 / 15 minutes |
| Max envois par IP | 10 / 15 minutes |
| Délai minimum entre 2 envois | 60 secondes |

### Vérification d'OTP (`/otp/verify`)

| Règle | Valeur |
|-------|--------|
| Max tentatives par code | 5 |
| Après 5 échecs | Code invalidé, demander un nouveau code |

### Implémentation

```typescript
// Compter les OTP envoyés dans les 15 dernières minutes
const recentOtps = await prisma.otpVerification.count({
  where: {
    phone,
    createdAt: { gte: new Date(Date.now() - 15 * 60 * 1000) },
  },
});

if (recentOtps >= 3) {
  throw new TooManyRequestsException('Trop de tentatives');
}
```

---

## 6. Intégration Twilio

### Variables d'environnement

```env
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_PHONE_NUMBER=+33xxxxxxxxx

# Mode dev : ne pas envoyer de SMS réel
SMS_DEV_MODE=true
```

### Service SMS

```typescript
@Injectable()
export class SmsService {
  private client: Twilio;

  constructor(private configService: ConfigService) {
    const accountSid = this.configService.get('TWILIO_ACCOUNT_SID');
    const authToken = this.configService.get('TWILIO_AUTH_TOKEN');
    this.client = new Twilio(accountSid, authToken);
  }

  async sendOtp(phone: string, code: string): Promise<void> {
    const isDevMode = this.configService.get('SMS_DEV_MODE') === 'true';

    if (isDevMode) {
      this.logger.log(`[DEV MODE] OTP for ${phone}: ${code}`);
      return;
    }

    await this.client.messages.create({
      body: `Votre code de vérification LivraSanté : ${code}. Valable 5 minutes.`,
      from: this.configService.get('TWILIO_PHONE_NUMBER'),
      to: phone,
    });
  }
}
```

---

## 7. Sécurité

### HMAC

Les nouveaux endpoints doivent supporter la signature HMAC comme les endpoints existants :
- Header `X-App-Id` : identifiant de l'application
- Header `X-App-Timestamp` : timestamp UNIX
- Header `X-App-Signature` : HMAC-SHA256 du payload

### Validation du numéro

- Format E.164 strictement validé
- Rejet des numéros surtaxés ou non-mobiles (optionnel, selon faisabilité)
- Normalisation côté serveur (supprimer espaces, tirets)

### Protection contre les abus

- Rate limiting strict (voir section 5)
- Monitoring des tentatives échouées par IP
- Possibilité de blacklister des numéros abusifs

---

## 8. Nettoyage automatique

### Cron Job

Ajouter un cron job pour supprimer les OTP expirés :

```typescript
@Cron('0 * * * *') // Toutes les heures
async cleanupExpiredOtps() {
  const deleted = await prisma.otpVerification.deleteMany({
    where: {
      expiresAt: { lt: new Date() },
    },
  });
  this.logger.log(`Cleaned up ${deleted.count} expired OTPs`);
}
```

---

## 9. Tests

### Scénarios à tester

1. **Envoi OTP** : numéro valide → code envoyé (ou loggé en dev mode)
2. **Vérification OTP** : code correct → tokens retournés
3. **Nouvel utilisateur** : premier OTP → `isNewUser: true`, compte créé
4. **Utilisateur existant** : OTP sur numéro connu → `isNewUser: false`, connexion
5. **Code expiré** : attendre 5+ min → erreur
6. **Code incorrect** : mauvais code → erreur, compteur incrémenté
7. **Rate limiting** : 4+ envois en 15 min → erreur 429
8. **Max tentatives** : 6+ vérifications → code invalidé
9. **Format téléphone** : formats invalides → erreur 400

---

## 10. Résumé des changements

| Composant | Action |
|-----------|--------|
| `OtpVerification` model | **Créer** — Nouveau modèle Prisma |
| `User.phone` field | **Ajouter** — Champ unique optionnel |
| `POST /v1/auth/otp/send` | **Créer** — Endpoint envoi OTP |
| `POST /v1/auth/otp/verify` | **Créer** — Endpoint vérification OTP |
| `SmsService` | **Créer** — Service Twilio + mode dev |
| `OtpService` | **Créer** — Génération/vérification OTP |
| Rate limiting | **Configurer** — Par numéro + par IP |
| Cron cleanup | **Ajouter** — Nettoyage OTP expirés |
| Variables .env | **Ajouter** — Twilio config + SMS_DEV_MODE |

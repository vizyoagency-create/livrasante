// =============================================================================
// LivraSanté — Illustration SVG Map
// Illustrations thématiques pour pages et empty states.
// Couleurs hardcodées pour correspondre au design system.
// =============================================================================

const PRIMARY = '#1B7A4A';
const PRIMARY_LIGHT = '#D1FAE5';
const PRIMARY_LIGHTER = '#ECFDF5';
const EMERALD = '#10B981';
const SECONDARY = '#2563EB';
const SECONDARY_LIGHT = '#DBEAFE';
const GRAY_200 = '#E5E7EB';
const GRAY_400 = '#9CA3AF';
const GRAY_600 = '#4B5563';
const WHITE = '#FFFFFF';

export const ILLUSTRATION_MAP: Record<string, string> = {
  // ─── Welcome — Livreur à vélo avec sac pharmacie ──────────────
  welcome: `<svg viewBox="0 0 280 280" fill="none" xmlns="http://www.w3.org/2000/svg">
    <!-- Sky / background circle -->
    <circle cx="140" cy="140" r="130" fill="${PRIMARY_LIGHTER}" opacity="0.5"/>
    <circle cx="140" cy="140" r="90" fill="${PRIMARY_LIGHT}" opacity="0.4"/>

    <!-- Road -->
    <ellipse cx="140" cy="230" rx="120" ry="12" fill="${GRAY_200}"/>

    <!-- Buildings silhouette -->
    <rect x="30" y="120" width="28" height="110" rx="2" fill="${GRAY_200}" opacity="0.7"/>
    <rect x="35" y="130" width="6" height="8" rx="1" fill="${WHITE}"/>
    <rect x="45" y="130" width="6" height="8" rx="1" fill="${WHITE}"/>
    <rect x="35" y="145" width="6" height="8" rx="1" fill="${WHITE}"/>
    <rect x="45" y="145" width="6" height="8" rx="1" fill="${WHITE}"/>

    <rect x="220" y="100" width="32" height="130" rx="2" fill="${GRAY_200}" opacity="0.7"/>
    <rect x="226" y="110" width="6" height="8" rx="1" fill="${WHITE}"/>
    <rect x="238" y="110" width="6" height="8" rx="1" fill="${WHITE}"/>
    <rect x="226" y="125" width="6" height="8" rx="1" fill="${WHITE}"/>
    <rect x="238" y="125" width="6" height="8" rx="1" fill="${WHITE}"/>

    <!-- Pharmacy building -->
    <rect x="62" y="140" width="44" height="90" rx="3" fill="${WHITE}" stroke="${PRIMARY}" stroke-width="2"/>
    <rect x="72" y="210" width="24" height="20" rx="2" fill="${PRIMARY_LIGHT}"/>
    <rect x="70" y="148" width="28" height="20" rx="2" fill="${PRIMARY_LIGHT}"/>
    <!-- Cross -->
    <rect x="80" y="152" width="8" height="14" rx="1" fill="${PRIMARY}"/>
    <rect x="77" y="156" width="14" height="6" rx="1" fill="${PRIMARY}"/>

    <!-- Animated bicycle + rider group (subtle bobbing) -->
    <g>
      <animateTransform attributeName="transform" type="translate" values="0,0; 0,-2; 0,0; 0,-1; 0,0" dur="1.2s" repeatCount="indefinite"/>

      <!-- Back wheel (animated rotation) -->
      <g>
        <circle cx="155" cy="212" r="20" stroke="${GRAY_600}" stroke-width="3" fill="none"/>
        <line x1="155" y1="196" x2="155" y2="228" stroke="${GRAY_400}" stroke-width="1.5"/>
        <line x1="139" y1="212" x2="171" y2="212" stroke="${GRAY_400}" stroke-width="1.5"/>
        <line x1="143" y1="200" x2="167" y2="224" stroke="${GRAY_400}" stroke-width="1.5"/>
        <line x1="167" y1="200" x2="143" y2="224" stroke="${GRAY_400}" stroke-width="1.5"/>
        <animateTransform attributeName="transform" type="rotate" from="0 155 212" to="360 155 212" dur="1.5s" repeatCount="indefinite"/>
      </g>

      <!-- Front wheel (animated rotation) -->
      <g>
        <circle cx="205" cy="212" r="20" stroke="${GRAY_600}" stroke-width="3" fill="none"/>
        <line x1="205" y1="196" x2="205" y2="228" stroke="${GRAY_400}" stroke-width="1.5"/>
        <line x1="189" y1="212" x2="221" y2="212" stroke="${GRAY_400}" stroke-width="1.5"/>
        <line x1="193" y1="200" x2="217" y2="224" stroke="${GRAY_400}" stroke-width="1.5"/>
        <line x1="217" y1="200" x2="193" y2="224" stroke="${GRAY_400}" stroke-width="1.5"/>
        <animateTransform attributeName="transform" type="rotate" from="0 205 212" to="360 205 212" dur="1.5s" repeatCount="indefinite"/>
      </g>

      <!-- Frame -->
      <line x1="155" y1="212" x2="175" y2="190" stroke="${EMERALD}" stroke-width="3" stroke-linecap="round"/>
      <line x1="175" y1="190" x2="205" y2="212" stroke="${EMERALD}" stroke-width="3" stroke-linecap="round"/>
      <line x1="175" y1="190" x2="195" y2="190" stroke="${EMERALD}" stroke-width="3" stroke-linecap="round"/>
      <line x1="195" y1="190" x2="205" y2="212" stroke="${EMERALD}" stroke-width="3" stroke-linecap="round"/>
      <!-- Handlebar -->
      <line x1="195" y1="190" x2="200" y2="178" stroke="${GRAY_600}" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="196" y1="180" x2="206" y2="178" stroke="${GRAY_600}" stroke-width="2.5" stroke-linecap="round"/>
      <!-- Seat -->
      <line x1="175" y1="190" x2="170" y2="180" stroke="${GRAY_600}" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="166" y1="180" x2="174" y2="180" stroke="${GRAY_600}" stroke-width="3" stroke-linecap="round"/>

      <!-- Rider body -->
      <circle cx="172" cy="155" r="12" fill="${PRIMARY_LIGHT}" stroke="${PRIMARY}" stroke-width="2"/>
      <!-- Helmet -->
      <path d="M162 150 Q172 138 182 150" fill="${EMERALD}" stroke="${EMERALD}" stroke-width="1.5"/>
      <!-- Body -->
      <path d="M172 167 L172 192" stroke="${PRIMARY}" stroke-width="3" stroke-linecap="round"/>
      <!-- Arms -->
      <path d="M172 175 L196 180" stroke="${PRIMARY}" stroke-width="2.5" stroke-linecap="round"/>
      <!-- Legs (alternating pedaling animation) -->
      <path d="M172 192 L160 212" stroke="${PRIMARY}" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M172 192 L180 205" stroke="${PRIMARY}" stroke-width="2.5" stroke-linecap="round"/>

      <!-- Delivery bag on back -->
      <rect x="156" y="168" width="22" height="24" rx="3" fill="${PRIMARY}" stroke="${WHITE}" stroke-width="1"/>
      <!-- Cross on bag -->
      <rect x="164" y="172" width="6" height="14" rx="1" fill="${WHITE}"/>
      <rect x="161" y="177" width="12" height="4" rx="1" fill="${WHITE}"/>
    </g>
  </svg>`,

  // ─── Auth — Shield avec cadenas ───────────────────────────────
  auth: `<svg viewBox="0 0 280 280" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="140" cy="140" r="120" fill="${PRIMARY_LIGHTER}" opacity="0.4"/>

    <!-- Shield -->
    <path d="M140 40 L220 75 L220 150 C220 200 180 240 140 255 C100 240 60 200 60 150 L60 75 Z"
          fill="${WHITE}" stroke="${PRIMARY}" stroke-width="3"/>

    <!-- Inner shield -->
    <path d="M140 60 L200 88 L200 150 C200 190 170 220 140 232 C110 220 80 190 80 150 L80 88 Z"
          fill="${PRIMARY_LIGHT}" opacity="0.5"/>

    <!-- Lock icon -->
    <rect x="118" y="140" width="44" height="36" rx="6" fill="${PRIMARY}" stroke="${WHITE}" stroke-width="2"/>
    <path d="M125 140 V126 C125 116 133 108 140 108 C147 108 155 116 155 126 V140"
          fill="none" stroke="${PRIMARY}" stroke-width="4" stroke-linecap="round"/>
    <!-- Keyhole -->
    <circle cx="140" cy="155" r="5" fill="${WHITE}"/>
    <rect x="138" y="157" width="4" height="8" rx="1" fill="${WHITE}"/>

    <!-- Checkmark accent -->
    <circle cx="200" cy="85" r="18" fill="${EMERALD}"/>
    <polyline points="192,85 198,91 210,79" fill="none" stroke="${WHITE}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>

    <!-- Decorative dots -->
    <circle cx="70" cy="100" r="4" fill="${PRIMARY}" opacity="0.2"/>
    <circle cx="55" cy="120" r="3" fill="${EMERALD}" opacity="0.3"/>
    <circle cx="210" cy="200" r="4" fill="${PRIMARY}" opacity="0.2"/>
    <circle cx="225" cy="180" r="3" fill="${EMERALD}" opacity="0.3"/>
  </svg>`,

  // ─── Empty Orders — Boîte vide ────────────────────────────────
  'empty-orders': `<svg viewBox="0 0 280 280" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="140" cy="140" r="110" fill="${PRIMARY_LIGHTER}" opacity="0.3"/>

    <!-- Box -->
    <path d="M80 110 L140 80 L200 110 L200 195 L140 225 L80 195 Z"
          fill="${WHITE}" stroke="${GRAY_400}" stroke-width="2"/>
    <path d="M80 110 L140 140 L200 110" fill="none" stroke="${GRAY_400}" stroke-width="2"/>
    <line x1="140" y1="140" x2="140" y2="225" stroke="${GRAY_400}" stroke-width="2"/>

    <!-- Left face -->
    <path d="M80 110 L140 140 L140 225 L80 195 Z" fill="${GRAY_200}" opacity="0.5"/>

    <!-- Flaps open -->
    <path d="M80 110 L100 85 L140 80" fill="none" stroke="${GRAY_400}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M200 110 L180 85 L140 80" fill="none" stroke="${GRAY_400}" stroke-width="2" stroke-linejoin="round"/>

    <!-- Question mark -->
    <text x="140" y="175" text-anchor="middle" font-family="Inter, sans-serif"
          font-size="36" font-weight="700" fill="${GRAY_400}">?</text>

    <!-- Decorative sparkles -->
    <path d="M60 90 L65 80 L70 90 L65 100 Z" fill="${PRIMARY}" opacity="0.2"/>
    <path d="M220 90 L225 80 L230 90 L225 100 Z" fill="${EMERALD}" opacity="0.2"/>
    <circle cx="50" cy="180" r="3" fill="${PRIMARY}" opacity="0.15"/>
    <circle cx="230" cy="170" r="3" fill="${EMERALD}" opacity="0.15"/>
  </svg>`,

  // ─── Empty Pharmacies — Recherche vide ────────────────────────
  'empty-pharmacies': `<svg viewBox="0 0 280 280" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="140" cy="140" r="110" fill="${PRIMARY_LIGHTER}" opacity="0.3"/>

    <!-- Magnifying glass -->
    <circle cx="130" cy="130" r="55" fill="${WHITE}" stroke="${PRIMARY}" stroke-width="3"/>
    <circle cx="130" cy="130" r="40" fill="${PRIMARY_LIGHT}" opacity="0.4"/>
    <line x1="170" y1="170" x2="210" y2="210" stroke="${PRIMARY}" stroke-width="6" stroke-linecap="round"/>

    <!-- Pharmacy cross in glass -->
    <rect x="123" y="113" width="14" height="34" rx="2" fill="${PRIMARY}" opacity="0.4"/>
    <rect x="113" y="123" width="34" height="14" rx="2" fill="${PRIMARY}" opacity="0.4"/>

    <!-- X mark -->
    <circle cx="210" cy="210" r="16" fill="${GRAY_400}" opacity="0.3"/>
    <line x1="203" y1="203" x2="217" y2="217" stroke="${GRAY_600}" stroke-width="3" stroke-linecap="round"/>
    <line x1="217" y1="203" x2="203" y2="217" stroke="${GRAY_600}" stroke-width="3" stroke-linecap="round"/>

    <!-- Decorative -->
    <circle cx="60" cy="80" r="4" fill="${PRIMARY}" opacity="0.15"/>
    <circle cx="230" cy="100" r="3" fill="${EMERALD}" opacity="0.2"/>
    <circle cx="70" cy="200" r="3" fill="${SECONDARY}" opacity="0.15"/>
  </svg>`,

  // ─── Success — Checkmark avec confettis ───────────────────────
  success: `<svg viewBox="0 0 280 280" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="140" cy="140" r="110" fill="${PRIMARY_LIGHTER}" opacity="0.3"/>

    <!-- Main circle -->
    <circle cx="140" cy="140" r="70" fill="${PRIMARY}" opacity="0.1"/>
    <circle cx="140" cy="140" r="55" fill="${WHITE}" stroke="${EMERALD}" stroke-width="4"/>

    <!-- Checkmark -->
    <polyline points="115,140 132,157 165,124" fill="none" stroke="${EMERALD}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>

    <!-- Confetti -->
    <rect x="60" y="70" width="8" height="8" rx="1" fill="${PRIMARY}" opacity="0.6" transform="rotate(20 64 74)"/>
    <rect x="200" y="60" width="10" height="6" rx="1" fill="${EMERALD}" opacity="0.5" transform="rotate(-15 205 63)"/>
    <rect x="220" y="120" width="6" height="10" rx="1" fill="${SECONDARY}" opacity="0.4" transform="rotate(30 223 125)"/>
    <rect x="50" y="150" width="8" height="6" rx="1" fill="#F59E0B" opacity="0.5" transform="rotate(-10 54 153)"/>
    <rect x="190" y="200" width="8" height="8" rx="1" fill="${PRIMARY}" opacity="0.4" transform="rotate(45 194 204)"/>
    <rect x="80" y="210" width="6" height="8" rx="1" fill="${EMERALD}" opacity="0.4" transform="rotate(-25 83 214)"/>

    <!-- Stars -->
    <circle cx="85" cy="95" r="4" fill="${PRIMARY}" opacity="0.3"/>
    <circle cx="210" cy="85" r="3" fill="${EMERALD}" opacity="0.4"/>
    <circle cx="195" cy="180" r="3" fill="${SECONDARY}" opacity="0.3"/>
    <circle cx="75" cy="170" r="4" fill="#F59E0B" opacity="0.3"/>

    <!-- Sparkle lines -->
    <line x1="58" y1="105" x2="70" y2="100" stroke="${PRIMARY}" stroke-width="2" stroke-linecap="round" opacity="0.3"/>
    <line x1="215" y1="155" x2="225" y2="148" stroke="${EMERALD}" stroke-width="2" stroke-linecap="round" opacity="0.3"/>
  </svg>`,

  // ─── Splash — Scène pharmacie/santé (plein écran) ─────────────
  splash: `<svg viewBox="0 0 400 500" fill="none" xmlns="http://www.w3.org/2000/svg">
    <!-- Ground ellipse -->
    <ellipse cx="200" cy="460" rx="180" ry="20" fill="${PRIMARY}" opacity="0.15"/>

    <!-- Large medicine bottle (center) -->
    <rect x="155" y="180" width="90" height="180" rx="12" fill="${WHITE}" stroke="${PRIMARY}" stroke-width="2.5"/>
    <rect x="165" y="165" width="70" height="25" rx="6" fill="${PRIMARY}"/>
    <rect x="172" y="170" width="56" height="15" rx="4" fill="#14532D"/>
    <!-- Label on bottle -->
    <rect x="170" y="220" width="60" height="50" rx="6" fill="${PRIMARY_LIGHT}"/>
    <!-- Heart + pulse on label -->
    <path d="M195 235 C195 228 185 228 185 235 C185 242 195 250 195 250 C195 250 205 242 205 235 C205 228 195 228 195 235Z" fill="${EMERALD}"/>
    <polyline points="172,260 182,260 188,248 194,270 200,252 206,260 228,260" fill="none" stroke="${PRIMARY}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- Rx symbol -->
    <text x="200" y="310" text-anchor="middle" font-family="Inter, serif" font-size="28" font-weight="700" fill="${PRIMARY}" opacity="0.15">Rx</text>

    <!-- Pill blister pack (left) -->
    <g transform="translate(30, 240) rotate(-12)">
      <rect width="80" height="120" rx="8" fill="${WHITE}" stroke="${GRAY_200}" stroke-width="2"/>
      <!-- Pills in blister -->
      <circle cx="22" cy="25" r="10" fill="${PRIMARY_LIGHT}" stroke="${PRIMARY}" stroke-width="1.5"/>
      <circle cx="52" cy="25" r="10" fill="${PRIMARY_LIGHT}" stroke="${PRIMARY}" stroke-width="1.5"/>
      <circle cx="22" cy="55" r="10" fill="${PRIMARY_LIGHT}" stroke="${PRIMARY}" stroke-width="1.5"/>
      <circle cx="52" cy="55" r="10" fill="${EMERALD}" stroke="${PRIMARY}" stroke-width="1.5"/>
      <circle cx="22" cy="85" r="10" fill="${EMERALD}" stroke="${PRIMARY}" stroke-width="1.5"/>
      <circle cx="52" cy="85" r="10" fill="${PRIMARY_LIGHT}" stroke="${PRIMARY}" stroke-width="1.5"/>
    </g>

    <!-- Small pill bottle (right) -->
    <g transform="translate(280, 280)">
      <rect x="0" y="20" width="55" height="100" rx="10" fill="${EMERALD}" stroke="${PRIMARY}" stroke-width="2"/>
      <rect x="5" y="8" width="45" height="18" rx="5" fill="${PRIMARY}"/>
      <rect x="10" y="12" width="35" height="10" rx="3" fill="#14532D"/>
      <!-- Label -->
      <rect x="10" y="45" width="35" height="30" rx="4" fill="${WHITE}" opacity="0.8"/>
      <rect x="15" y="53" width="25" height="3" rx="1" fill="${PRIMARY}" opacity="0.4"/>
      <rect x="15" y="60" width="18" height="3" rx="1" fill="${PRIMARY}" opacity="0.3"/>
    </g>

    <!-- Stethoscope (left top) -->
    <g transform="translate(40, 140)">
      <path d="M25 0 C25 0 10 30 10 55 C10 72 20 82 35 82 C50 82 60 72 60 55 C60 30 45 0 45 0"
            fill="none" stroke="${PRIMARY}" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="35" cy="90" r="14" fill="${WHITE}" stroke="${PRIMARY}" stroke-width="3"/>
      <circle cx="35" cy="90" r="6" fill="${PRIMARY_LIGHT}"/>
      <!-- Earpieces -->
      <line x1="25" y1="0" x2="20" y2="-8" stroke="${PRIMARY}" stroke-width="3" stroke-linecap="round"/>
      <line x1="45" y1="0" x2="50" y2="-8" stroke="${PRIMARY}" stroke-width="3" stroke-linecap="round"/>
      <circle cx="20" cy="-10" r="4" fill="${GRAY_400}"/>
      <circle cx="50" cy="-10" r="4" fill="${GRAY_400}"/>
    </g>

    <!-- Pharmacy cross (top right) -->
    <g transform="translate(290, 120)">
      <circle cx="30" cy="30" r="30" fill="${PRIMARY}" opacity="0.1"/>
      <rect x="20" y="8" width="20" height="44" rx="4" fill="${PRIMARY}"/>
      <rect x="8" y="20" width="44" height="20" rx="4" fill="${PRIMARY}"/>
    </g>

    <!-- Scattered pills -->
    <!-- Capsule 1 -->
    <g transform="translate(90, 410) rotate(25)">
      <rect width="30" height="14" rx="7" fill="${EMERALD}"/>
      <rect x="15" width="15" height="14" rx="0" fill="${PRIMARY}"/>
      <rect x="15" width="15" height="14" rx="7" fill="${PRIMARY}" style="clip-path: inset(0 0 0 0)"/>
    </g>
    <!-- Capsule 2 -->
    <g transform="translate(260, 430) rotate(-15)">
      <rect width="24" height="12" rx="6" fill="${PRIMARY_LIGHT}" stroke="${PRIMARY}" stroke-width="1.5"/>
      <rect x="12" width="12" height="12" rx="6" fill="${PRIMARY}" opacity="0.6"/>
    </g>
    <!-- Round pills -->
    <circle cx="320" cy="400" r="8" fill="${WHITE}" stroke="${EMERALD}" stroke-width="2"/>
    <circle cx="140" cy="440" r="6" fill="${WHITE}" stroke="${PRIMARY}" stroke-width="1.5"/>
    <circle cx="310" cy="445" r="5" fill="${PRIMARY_LIGHT}" stroke="${EMERALD}" stroke-width="1.5"/>

    <!-- Decorative sparkles -->
    <path d="M350 170 L355 160 L360 170 L355 180 Z" fill="${EMERALD}" opacity="0.4"/>
    <path d="M60 350 L64 342 L68 350 L64 358 Z" fill="${PRIMARY}" opacity="0.3"/>
    <circle cx="340" cy="260" r="4" fill="${PRIMARY}" opacity="0.2"/>
    <circle cx="45" cy="420" r="3" fill="${EMERALD}" opacity="0.3"/>
    <circle cx="365" cy="380" r="3" fill="${PRIMARY}" opacity="0.2"/>

    <!-- Plus signs (medical) -->
    <g transform="translate(130, 140)" opacity="0.2">
      <rect x="4" width="4" height="12" rx="1" fill="${PRIMARY}"/>
      <rect y="4" width="12" height="4" rx="1" fill="${PRIMARY}"/>
    </g>
    <g transform="translate(340, 330)" opacity="0.15">
      <rect x="3" width="3" height="9" rx="1" fill="${EMERALD}"/>
      <rect y="3" width="9" height="3" rx="1" fill="${EMERALD}"/>
    </g>
  </svg>`,

  // ─── Phone Login — Smartphone avec bulle OTP ─────────────────
  'phone-login': `<svg viewBox="0 0 280 280" fill="none" xmlns="http://www.w3.org/2000/svg">
    <!-- Background circles -->
    <circle cx="140" cy="140" r="130" fill="${PRIMARY_LIGHTER}" opacity="0.5"/>
    <circle cx="140" cy="140" r="90" fill="${PRIMARY_LIGHT}" opacity="0.35"/>

    <!-- Smartphone body -->
    <rect x="95" y="55" width="90" height="170" rx="14" fill="${WHITE}" stroke="${PRIMARY}" stroke-width="2.5"/>
    <!-- Screen -->
    <rect x="103" y="72" width="74" height="130" rx="4" fill="${PRIMARY_LIGHTER}" opacity="0.6"/>
    <!-- Top notch -->
    <rect x="127" y="60" width="26" height="5" rx="2.5" fill="${GRAY_200}"/>
    <!-- Home indicator -->
    <rect x="122" y="215" width="36" height="4" rx="2" fill="${GRAY_200}"/>

    <!-- Message icon on screen -->
    <rect x="117" y="105" width="46" height="34" rx="8" fill="${PRIMARY}" opacity="0.15"/>
    <rect x="123" y="113" width="20" height="3" rx="1.5" fill="${PRIMARY}" opacity="0.4"/>
    <rect x="123" y="120" width="30" height="3" rx="1.5" fill="${PRIMARY}" opacity="0.3"/>
    <rect x="123" y="127" width="14" height="3" rx="1.5" fill="${PRIMARY}" opacity="0.2"/>

    <!-- OTP dots on screen -->
    <g>
      <circle cx="119" cy="160" r="6" fill="${WHITE}" stroke="${PRIMARY}" stroke-width="1.5"/>
      <circle cx="137" cy="160" r="6" fill="${WHITE}" stroke="${PRIMARY}" stroke-width="1.5"/>
      <circle cx="155" cy="160" r="6" fill="${WHITE}" stroke="${PRIMARY}" stroke-width="1.5"/>
      <circle cx="119" cy="160" r="2.5" fill="${PRIMARY}"/>
      <circle cx="137" cy="160" r="2.5" fill="${PRIMARY}"/>
    </g>

    <!-- Notification bubble (floating, top-right) -->
    <g>
      <animateTransform attributeName="transform" type="translate" values="0,0; 0,-3; 0,0" dur="2s" repeatCount="indefinite"/>
      <rect x="168" y="62" width="72" height="44" rx="12" fill="${EMERALD}" stroke="${WHITE}" stroke-width="2"/>
      <!-- Bubble tail -->
      <polygon points="175,106 168,106 178,116" fill="${EMERALD}"/>
      <polygon points="176,104 170,104 178,113" fill="${EMERALD}"/>
      <!-- OTP code text -->
      <text x="204" y="80" text-anchor="middle" font-family="Montserrat, Inter, sans-serif" font-size="11" font-weight="700" fill="${WHITE}" letter-spacing="1">CODE</text>
      <text x="204" y="97" text-anchor="middle" font-family="Montserrat, Inter, sans-serif" font-size="16" font-weight="800" fill="${WHITE}" letter-spacing="3">• • • •</text>
    </g>

    <!-- Shield with checkmark (bottom-left) -->
    <g transform="translate(30, 170)">
      <path d="M24 4 L44 14 L44 30 C44 42 34 50 24 54 C14 50 4 42 4 30 L4 14 Z"
            fill="${WHITE}" stroke="${EMERALD}" stroke-width="2"/>
      <path d="M24 12 L38 20 L38 30 C38 38 32 44 24 48 C16 44 10 38 10 30 L10 20 Z"
            fill="${PRIMARY_LIGHT}" opacity="0.6"/>
      <polyline points="16,30 22,36 34,24" fill="none" stroke="${EMERALD}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    </g>

    <!-- Decorative elements -->
    <circle cx="55" cy="85" r="4" fill="${PRIMARY}" opacity="0.2"/>
    <circle cx="240" cy="180" r="3" fill="${EMERALD}" opacity="0.3"/>
    <circle cx="45" cy="140" r="3" fill="${EMERALD}" opacity="0.2"/>
    <path d="M230 100 L235 90 L240 100 L235 110 Z" fill="${PRIMARY}" opacity="0.15"/>
    <path d="M60 220 L64 212 L68 220 L64 228 Z" fill="${EMERALD}" opacity="0.2"/>

    <!-- Small plus signs -->
    <g transform="translate(220, 140)" opacity="0.15">
      <rect x="4" width="4" height="12" rx="1" fill="${PRIMARY}"/>
      <rect y="4" width="12" height="4" rx="1" fill="${PRIMARY}"/>
    </g>
    <g transform="translate(50, 60)" opacity="0.12">
      <rect x="3" width="3" height="9" rx="1" fill="${EMERALD}"/>
      <rect y="3" width="9" height="3" rx="1" fill="${EMERALD}"/>
    </g>
  </svg>`,

  // ─── Verify OTP — Bouclier de vérification avec code ────────
  'verify-otp': `<svg viewBox="0 0 280 280" fill="none" xmlns="http://www.w3.org/2000/svg">
    <!-- Background circle -->
    <circle cx="140" cy="140" r="120" fill="${PRIMARY_LIGHTER}" opacity="0.4"/>

    <!-- Main shield (with subtle pulse animation) -->
    <g>
      <animateTransform attributeName="transform" type="scale" values="1; 1.02; 1" dur="3s" repeatCount="indefinite" additive="sum" calcMode="spline" keySplines="0.4 0 0.2 1; 0.4 0 0.2 1"/>
      <animateTransform attributeName="transform" type="translate" values="0,0; 0,0; 0,0" dur="3s" repeatCount="indefinite" additive="sum"/>

      <!-- Shield outer -->
      <path d="M140 38 L225 75 L225 155 C225 210 185 248 140 262 C95 248 55 210 55 155 L55 75 Z"
            fill="${WHITE}" stroke="${PRIMARY}" stroke-width="3"/>
      <!-- Shield inner fill -->
      <path d="M140 58 L205 88 L205 155 C205 198 175 228 140 240 C105 228 75 198 75 155 L75 88 Z"
            fill="${PRIMARY_LIGHT}" opacity="0.4"/>
    </g>

    <!-- 4 OTP code boxes inside shield -->
    <g>
      <rect x="84" y="135" width="30" height="38" rx="6" fill="${WHITE}" stroke="${PRIMARY}" stroke-width="2"/>
      <rect x="120" y="135" width="30" height="38" rx="6" fill="${WHITE}" stroke="${PRIMARY}" stroke-width="2"/>
      <rect x="156" y="135" width="30" height="38" rx="6" fill="${WHITE}" stroke="${PRIMARY}" stroke-width="2"/>

      <!-- Last box filled (success state) -->
      <rect x="84" y="135" width="30" height="38" rx="6" fill="${PRIMARY_LIGHT}" stroke="${PRIMARY}" stroke-width="2"/>
      <text x="99" y="162" text-anchor="middle" font-family="Montserrat, Inter, sans-serif" font-size="20" font-weight="700" fill="${PRIMARY}">4</text>

      <rect x="120" y="135" width="30" height="38" rx="6" fill="${PRIMARY_LIGHT}" stroke="${PRIMARY}" stroke-width="2"/>
      <text x="135" y="162" text-anchor="middle" font-family="Montserrat, Inter, sans-serif" font-size="20" font-weight="700" fill="${PRIMARY}">8</text>

      <rect x="156" y="135" width="30" height="38" rx="6" fill="${PRIMARY_LIGHT}" stroke="${PRIMARY}" stroke-width="2"/>
      <text x="171" y="162" text-anchor="middle" font-family="Montserrat, Inter, sans-serif" font-size="20" font-weight="700" fill="${PRIMARY}">2</text>

      <!-- Cursor blinking on last box -->
      <rect x="192" y="135" width="30" height="38" rx="6" fill="${WHITE}" stroke="${EMERALD}" stroke-width="2.5"/>
      <line x1="207" y1="143" x2="207" y2="165" stroke="${EMERALD}" stroke-width="2" stroke-linecap="round">
        <animate attributeName="opacity" values="1;0;1" dur="1s" repeatCount="indefinite"/>
      </line>
    </g>

    <!-- Unlocked padlock (top, above shield) -->
    <g transform="translate(124, 72)">
      <rect x="4" y="18" width="24" height="20" rx="4" fill="${EMERALD}" stroke="${WHITE}" stroke-width="1.5"/>
      <!-- Open shackle -->
      <path d="M8 18 V12 C8 6 12 2 16 2 C20 2 24 6 24 12" fill="none" stroke="${EMERALD}" stroke-width="3" stroke-linecap="round"/>
      <!-- Keyhole -->
      <circle cx="16" cy="27" r="3" fill="${WHITE}"/>
      <rect x="15" y="29" width="2" height="4" rx="0.5" fill="${WHITE}"/>
    </g>

    <!-- Confetti / sparkle elements -->
    <rect x="48" y="80" width="8" height="8" rx="1.5" fill="${PRIMARY}" opacity="0.5" transform="rotate(20 52 84)"/>
    <rect x="220" y="70" width="10" height="6" rx="1.5" fill="${EMERALD}" opacity="0.45" transform="rotate(-15 225 73)"/>
    <rect x="40" y="180" width="6" height="8" rx="1.5" fill="#F59E0B" opacity="0.4" transform="rotate(30 43 184)"/>
    <rect x="230" y="190" width="8" height="8" rx="1.5" fill="${PRIMARY}" opacity="0.35" transform="rotate(45 234 194)"/>

    <!-- Stars -->
    <circle cx="60" cy="110" r="4" fill="${PRIMARY}" opacity="0.25"/>
    <circle cx="230" cy="120" r="3" fill="${EMERALD}" opacity="0.35"/>
    <circle cx="50" cy="210" r="3" fill="${EMERALD}" opacity="0.3"/>
    <circle cx="240" cy="230" r="4" fill="${PRIMARY}" opacity="0.2"/>

    <!-- Sparkle diamond shapes -->
    <path d="M235 155 L239 147 L243 155 L239 163 Z" fill="${EMERALD}" opacity="0.3"/>
    <path d="M45" y="145" d="M45 145 L48 139 L51 145 L48 151 Z" fill="${PRIMARY}" opacity="0.2"/>

    <!-- Small plus signs -->
    <g transform="translate(65, 55)" opacity="0.15">
      <rect x="4" width="4" height="12" rx="1" fill="${PRIMARY}"/>
      <rect y="4" width="12" height="4" rx="1" fill="${PRIMARY}"/>
    </g>
    <g transform="translate(218, 240)" opacity="0.12">
      <rect x="3" width="3" height="9" rx="1" fill="${EMERALD}"/>
      <rect y="3" width="9" height="3" rx="1" fill="${EMERALD}"/>
    </g>
  </svg>`,

  // ─── Delivery tracking ────────────────────────────────────────
  'delivery-tracking': `<svg viewBox="0 0 280 280" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="140" cy="140" r="110" fill="${SECONDARY_LIGHT}" opacity="0.3"/>

    <!-- Map background -->
    <rect x="50" y="60" width="180" height="160" rx="12" fill="${WHITE}" stroke="${GRAY_200}" stroke-width="2"/>

    <!-- Map grid lines -->
    <line x1="50" y1="110" x2="230" y2="110" stroke="${GRAY_200}" stroke-width="1" opacity="0.5"/>
    <line x1="50" y1="160" x2="230" y2="160" stroke="${GRAY_200}" stroke-width="1" opacity="0.5"/>
    <line x1="110" y1="60" x2="110" y2="220" stroke="${GRAY_200}" stroke-width="1" opacity="0.5"/>
    <line x1="170" y1="60" x2="170" y2="220" stroke="${GRAY_200}" stroke-width="1" opacity="0.5"/>

    <!-- Route line (dashed) -->
    <path d="M90 190 Q120 140 140 130 Q160 120 200 90"
          fill="none" stroke="${SECONDARY}" stroke-width="3" stroke-dasharray="8 4" stroke-linecap="round"/>

    <!-- Start pin -->
    <circle cx="90" cy="190" r="8" fill="${PRIMARY}"/>
    <circle cx="90" cy="190" r="4" fill="${WHITE}"/>

    <!-- End pin -->
    <path d="M200 68 C210 68 216 76 216 84 C216 96 200 108 200 108 C200 108 184 96 184 84 C184 76 190 68 200 68Z"
          fill="${SECONDARY}" stroke="${WHITE}" stroke-width="2"/>
    <circle cx="200" cy="83" r="4" fill="${WHITE}"/>

    <!-- Scooter icon at midpoint -->
    <circle cx="145" cy="128" r="14" fill="${EMERALD}" stroke="${WHITE}" stroke-width="2"/>
    <path d="M138 128 L142 124 L148 128 L152 128" fill="none" stroke="${WHITE}" stroke-width="2" stroke-linecap="round"/>
    <circle cx="140" cy="131" r="2" fill="${WHITE}"/>
    <circle cx="150" cy="131" r="2" fill="${WHITE}"/>
  </svg>`,

  // ─── Avatar Homme — Silhouette stylisée moderne ─────────────────
  'avatar-male': `<svg viewBox="0 0 280 280" fill="none" xmlns="http://www.w3.org/2000/svg">
    <!-- Background gradient circle -->
    <circle cx="140" cy="140" r="130" fill="${PRIMARY_LIGHTER}"/>
    <circle cx="140" cy="140" r="95" fill="${PRIMARY_LIGHT}" opacity="0.5"/>

    <!-- Decorative sparkles -->
    <path d="M200 55 L203 62 L210 65 L203 68 L200 75 L197 68 L190 65 L197 62Z" fill="${EMERALD}" opacity="0.6"/>
    <circle cx="75" cy="85" r="3" fill="${PRIMARY}" opacity="0.3"/>
    <circle cx="210" cy="105" r="2.5" fill="${EMERALD}" opacity="0.4"/>
    <circle cx="62" cy="170" r="2" fill="${PRIMARY}" opacity="0.25"/>

    <!-- Body / Shoulders (rounded shirt shape) -->
    <path d="M80 240 C80 200 100 180 140 175 C180 180 200 200 200 240 L80 240Z"
          fill="${WHITE}" stroke="${PRIMARY_LIGHT}" stroke-width="1.5"/>
    <!-- Collar V -->
    <path d="M125 178 L140 198 L155 178" fill="none" stroke="${PRIMARY_LIGHT}" stroke-width="2" stroke-linecap="round"/>

    <!-- Neck -->
    <rect x="128" y="155" width="24" height="24" rx="12" fill="#FDE8D0"/>

    <!-- Head -->
    <circle cx="140" cy="120" r="48" fill="#FDE8D0"/>

    <!-- Hair (short, masculine) -->
    <path d="M92 115 C92 80 112 58 140 58 C168 58 188 80 188 115 C188 105 185 85 175 75 C165 65 155 62 140 62 C125 62 115 65 105 75 C95 85 92 105 92 115Z"
          fill="${PRIMARY}" opacity="0.85"/>
    <!-- Side hair detail -->
    <path d="M92 115 C90 108 92 95 98 85" fill="none" stroke="${PRIMARY}" stroke-width="3" opacity="0.5" stroke-linecap="round"/>
    <path d="M188 115 C190 108 188 95 182 85" fill="none" stroke="${PRIMARY}" stroke-width="3" opacity="0.5" stroke-linecap="round"/>

    <!-- Eyes -->
    <ellipse cx="122" cy="122" rx="4" ry="4.5" fill="${GRAY_600}"/>
    <ellipse cx="158" cy="122" rx="4" ry="4.5" fill="${GRAY_600}"/>
    <!-- Eye highlights -->
    <circle cx="123.5" cy="120.5" r="1.5" fill="${WHITE}"/>
    <circle cx="159.5" cy="120.5" r="1.5" fill="${WHITE}"/>

    <!-- Eyebrows -->
    <path d="M113 112 C116 109 122 108 128 110" fill="none" stroke="${GRAY_600}" stroke-width="2" stroke-linecap="round"/>
    <path d="M152 110 C158 108 164 109 167 112" fill="none" stroke="${GRAY_600}" stroke-width="2" stroke-linecap="round"/>

    <!-- Nose (subtle) -->
    <path d="M137 128 C137 134 140 137 143 134" fill="none" stroke="#E8C9AD" stroke-width="1.5" stroke-linecap="round"/>

    <!-- Mouth (friendly smile) -->
    <path d="M128 143 C133 149 147 149 152 143" fill="none" stroke="#D4A68C" stroke-width="2" stroke-linecap="round"/>

    <!-- Sparkle large -->
    <path d="M215 145 L218 155 L228 158 L218 161 L215 171 L212 161 L202 158 L212 155Z" fill="${PRIMARY}" opacity="0.15"/>
  </svg>`,

  // ─── Avatar Femme — Silhouette stylisée moderne ─────────────────
  'avatar-female': `<svg viewBox="0 0 280 280" fill="none" xmlns="http://www.w3.org/2000/svg">
    <!-- Background gradient circle -->
    <circle cx="140" cy="140" r="130" fill="${PRIMARY_LIGHTER}"/>
    <circle cx="140" cy="140" r="95" fill="${PRIMARY_LIGHT}" opacity="0.5"/>

    <!-- Decorative sparkles -->
    <path d="M195 50 L198 57 L205 60 L198 63 L195 70 L192 63 L185 60 L192 57Z" fill="${EMERALD}" opacity="0.6"/>
    <circle cx="70" cy="80" r="3" fill="${PRIMARY}" opacity="0.3"/>
    <circle cx="215" cy="100" r="2.5" fill="${EMERALD}" opacity="0.4"/>
    <circle cx="58" cy="165" r="2" fill="${PRIMARY}" opacity="0.25"/>

    <!-- Body / Shoulders (slimmer, V-neck) -->
    <path d="M85 240 C85 205 105 185 140 178 C175 185 195 205 195 240 L85 240Z"
          fill="${WHITE}" stroke="${PRIMARY_LIGHT}" stroke-width="1.5"/>
    <!-- V-neck -->
    <path d="M120 180 L140 205 L160 180" fill="none" stroke="${PRIMARY_LIGHT}" stroke-width="2" stroke-linecap="round"/>

    <!-- Neck -->
    <rect x="130" y="155" width="20" height="24" rx="10" fill="#FDE8D0"/>

    <!-- Head -->
    <circle cx="140" cy="118" r="48" fill="#FDE8D0"/>

    <!-- Hair (long, feminine — falls down past shoulders) -->
    <path d="M88 112 C88 74 110 52 140 52 C170 52 192 74 192 112 C192 100 190 78 178 68 C166 58 153 55 140 55 C127 55 114 58 102 68 C90 78 88 100 88 112Z"
          fill="${PRIMARY}" opacity="0.85"/>
    <!-- Left hair strand (flowing down) -->
    <path d="M88 112 C85 130 82 155 84 185 C86 200 90 210 92 215"
          fill="none" stroke="${PRIMARY}" stroke-width="14" opacity="0.7" stroke-linecap="round"/>
    <path d="M88 112 C86 125 84 145 85 170"
          fill="none" stroke="${PRIMARY}" stroke-width="10" opacity="0.5" stroke-linecap="round"/>
    <!-- Right hair strand (flowing down) -->
    <path d="M192 112 C195 130 198 155 196 185 C194 200 190 210 188 215"
          fill="none" stroke="${PRIMARY}" stroke-width="14" opacity="0.7" stroke-linecap="round"/>
    <path d="M192 112 C194 125 196 145 195 170"
          fill="none" stroke="${PRIMARY}" stroke-width="10" opacity="0.5" stroke-linecap="round"/>
    <!-- Top hair volume -->
    <ellipse cx="140" cy="68" rx="38" ry="12" fill="${PRIMARY}" opacity="0.3"/>

    <!-- Eyes (slightly larger, with lashes) -->
    <ellipse cx="122" cy="120" rx="4.5" ry="5" fill="${GRAY_600}"/>
    <ellipse cx="158" cy="120" rx="4.5" ry="5" fill="${GRAY_600}"/>
    <!-- Eye highlights -->
    <circle cx="123.5" cy="118.5" r="1.8" fill="${WHITE}"/>
    <circle cx="159.5" cy="118.5" r="1.8" fill="${WHITE}"/>
    <!-- Eyelashes -->
    <path d="M113 115 C115 112 118 111 121 112" fill="none" stroke="${GRAY_600}" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M159 112 C162 111 165 112 167 115" fill="none" stroke="${GRAY_600}" stroke-width="1.5" stroke-linecap="round"/>

    <!-- Nose (subtle) -->
    <path d="M137 126 C137 132 140 135 143 132" fill="none" stroke="#E8C9AD" stroke-width="1.5" stroke-linecap="round"/>

    <!-- Mouth (warm smile) -->
    <path d="M127 141 C132 148 148 148 153 141" fill="none" stroke="#D4A68C" stroke-width="2" stroke-linecap="round"/>
    <!-- Lower lip highlight -->
    <path d="M133 144 C137 146 143 146 147 144" fill="#E8B4A0" opacity="0.3"/>

    <!-- Sparkle large -->
    <path d="M220 140 L223 150 L233 153 L223 156 L220 166 L217 156 L207 153 L217 150Z" fill="${PRIMARY}" opacity="0.15"/>
  </svg>`,
};

/** List of all available illustration names */
export const ILLUSTRATION_NAMES = Object.keys(ILLUSTRATION_MAP);

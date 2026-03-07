/**
 * Normalize a phone number to E.164 format.
 * Strips non-digit characters and prepends the country code.
 *
 * Examples:
 *   "06 12 34 56 78" → "+33612345678"
 *   "0612345678"     → "+33612345678"
 *   "+33612345678"   → "+33612345678"
 */
export function normalizePhone(
  phone: string,
  countryCode = '+33',
): string {
  // If already in E.164 format, return as-is
  if (phone.startsWith('+')) {
    return phone.replace(/\s/g, '');
  }

  let cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('0')) {
    cleaned = cleaned.substring(1);
  }
  return countryCode + cleaned;
}

/**
 * Format a phone number for display.
 *
 * Examples:
 *   "+33612345678" → "06 12 34 56 78"
 *   "+33612345678" → "06 12 34 56 78"
 */
export function formatPhoneDisplay(phone: string): string {
  if (phone.startsWith('+33')) {
    const local = '0' + phone.substring(3);
    return local.replace(/(\d{2})(?=\d)/g, '$1 ').trim();
  }
  return phone;
}

/**
 * Mask a phone number for display (e.g. in OTP verification).
 *
 * Example:
 *   "+33612345678" → "+33 6 •• •• 56 78"
 */
export function maskPhone(phone: string): string {
  if (phone.length < 8) return phone;
  const prefix = phone.substring(0, 5);
  const suffix = phone.substring(phone.length - 4);
  return `${prefix} •• •• ${suffix.substring(0, 2)} ${suffix.substring(2)}`;
}

/**
 * Available country codes for the phone input selector.
 */
export const COUNTRY_CODES = [
  { code: '+33', flag: '\u{1F1EB}\u{1F1F7}', label: 'France' },
  { code: '+32', flag: '\u{1F1E7}\u{1F1EA}', label: 'Belgique' },
  { code: '+41', flag: '\u{1F1E8}\u{1F1ED}', label: 'Suisse' },
  { code: '+352', flag: '\u{1F1F1}\u{1F1FA}', label: 'Luxembourg' },
  { code: '+212', flag: '\u{1F1F2}\u{1F1E6}', label: 'Maroc' },
  { code: '+216', flag: '\u{1F1F9}\u{1F1F3}', label: 'Tunisie' },
  { code: '+213', flag: '\u{1F1E9}\u{1F1FF}', label: 'Algérie' },
] as const;

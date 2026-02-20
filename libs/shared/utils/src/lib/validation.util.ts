/**
 * Valide un numéro SIRET (14 chiffres, algorithme de Luhn)
 */
export function isValidSiret(siret: string): boolean {
  if (!/^\d{14}$/.test(siret)) {
    return false;
  }

  let sum = 0;
  for (let i = 0; i < 14; i++) {
    let digit = parseInt(siret[i], 10);
    if (i % 2 === 0) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

/**
 * Valide un numéro de téléphone français (+33 ou 0)
 */
export function isValidPhone(phone: string): boolean {
  return /^(\+33|0)[1-9](\d{2}){4}$/.test(phone.replace(/\s/g, ''));
}

/**
 * Valide un format d'email basique
 */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Calcule la distance entre deux points GPS en km (formule de Haversine)
 */
export function calculateHaversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371; // Rayon de la Terre en km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg: number): number {
  return deg * (Math.PI / 180);
}

export interface DeliveryFeeOptions {
  baseFee?: number;
  nightFee?: number;
  feePerKm?: number;
  freeRadiusKm?: number;
  isNight?: boolean;
}

/**
 * Calcule les frais de livraison en fonction de la distance
 */
export function calculateDeliveryFee(
  distanceKm: number,
  options: DeliveryFeeOptions = {}
): number {
  const {
    baseFee = 7.99,
    nightFee = 9.99,
    feePerKm = 1,
    freeRadiusKm = 3,
    isNight = false,
  } = options;

  const fee = isNight ? nightFee : baseFee;

  if (distanceKm <= freeRadiusKm) {
    return fee;
  }

  const extraKm = distanceKm - freeRadiusKm;
  return Math.round((fee + extraKm * feePerKm) * 100) / 100;
}

/**
 * Vérifie si l'heure actuelle est dans la plage horaire de nuit
 */
export function isNightTime(
  date: Date = new Date(),
  nightStart = 20,
  nightEnd = 7
): boolean {
  const hours = date.getHours();
  return hours >= nightStart || hours < nightEnd;
}

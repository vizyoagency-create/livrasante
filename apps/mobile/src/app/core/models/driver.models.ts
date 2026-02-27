// ─── Driver Models ──────────────────────────────────────────────

export enum VehicleType {
  BICYCLE = 'BICYCLE',
  SCOOTER = 'SCOOTER',
  CAR = 'CAR',
}

export const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
  [VehicleType.BICYCLE]: 'Vélo',
  [VehicleType.SCOOTER]: 'Scooter',
  [VehicleType.CAR]: 'Voiture',
};

export interface DriverProfile {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  idDocUrl: string | null;
  kbisUrl: string | null;
  ribIban: string | null;
  vehicleType: VehicleType;
  vehiclePhoto: string | null;
  isValidated: boolean;
  isAvailable: boolean;
  currentLat: number | null;
  currentLng: number | null;
  createdAt: string;
}

export interface UpdateDriverProfile {
  idDocUrl?: string;
  kbisUrl?: string;
  ribIban?: string;
  vehicleType?: VehicleType;
  vehiclePhoto?: string;
}

export interface DriverDailyStats {
  deliveriesToday: number;
  earningsToday: number;
}

export interface NewMissionEvent {
  orderId: string;
  pharmacyName: string;
  pharmacyAddress: string;
  clientAddress: string;
  distance: number;
  estimatedFee: number;
  timestamp: string;
}

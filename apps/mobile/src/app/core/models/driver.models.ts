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
  deliveryFee: number;
  timestamp: string;
}

// ─── Mission Detail ────────────────────────────────────────────

export interface MissionDetail {
  id: string;
  status: string;
  totalAmount: number;
  deliveryFee: number;
  platformFee: number;
  deliveryConfirmationUrl: string | null;
  deliveredAt: string | null;
  createdAt: string;
  pharmacy: {
    id: string;
    name: string;
    address: string;
    city: string;
    postalCode: string;
    lat: number;
    lng: number;
    phone: string | null;
  };
  client: {
    id: string;
    firstName: string;
    lastName: string;
    user: { phone: string | null; displayName: string };
  };
  address: {
    id: string;
    label: string;
    street: string;
    city: string;
    postalCode: string;
    lat: number;
    lng: number;
  };
  items: Array<{
    id: string;
    label: string;
    quantity: number;
    unitPrice: number;
  }>;
}

export enum MissionStep {
  RECAP = 'RECAP',
  TO_PHARMACY = 'TO_PHARMACY',
  AT_PHARMACY = 'AT_PHARMACY',
  TO_CLIENT = 'TO_CLIENT',
  CONFIRM = 'CONFIRM',
  DONE = 'DONE',
}

// ─── Order History ────────────────────────────────────────────

export interface DriverOrderHistoryItem {
  id: string;
  status: string;
  totalAmount: number;
  deliveryFee: number;
  driverFee: number;
  createdAt: string;
  deliveredAt: string | null;
  pharmacy: { id: string; name: string; address: string; city: string };
  address: { street: string; city: string };
  client: {
    firstName: string;
    lastName: string;
    user: { displayName: string };
  };
}

export interface DriverOrderHistoryResponse {
  data: DriverOrderHistoryItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    totalEarned: number;
  };
}

// ─── Earnings ─────────────────────────────────────────────────

export interface EarningsPeriodStats {
  earnings: number;
  deliveries: number;
}

export interface DailyBreakdownItem {
  date: string;
  earnings: number;
  deliveries: number;
}

export interface DriverEarningsResponse {
  today: EarningsPeriodStats;
  week: EarningsPeriodStats;
  month: EarningsPeriodStats;
  dailyBreakdown: DailyBreakdownItem[];
}

// ─── Profile with Rating ──────────────────────────────────────

export interface DriverProfileWithRating extends DriverProfile {
  averageRating: number | null;
  reviewCount: number;
}

export enum VehicleType {
  BICYCLE = 'BICYCLE',
  SCOOTER = 'SCOOTER',
  CAR = 'CAR',
}

export interface Driver {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  idDocUrl: string | null;
  kbisUrl: string | null;
  ribIban: string | null;
  vehicleType: VehicleType;
  isValidated: boolean;
  isAvailable: boolean;
  currentLat: number | null;
  currentLng: number | null;
  createdAt: Date;
}

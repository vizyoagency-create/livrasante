export interface Pharmacy {
  id: string;
  userId: string;
  name: string;
  siret: string;
  licenceUrl: string | null;
  address: string;
  city: string;
  postalCode: string;
  lat: number;
  lng: number;
  phone: string | null;
  isValidated: boolean;
  openingHours: Record<string, unknown> | null;
  createdAt: Date;
}

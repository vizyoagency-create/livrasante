export interface Client {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  carteVitaleUrl: string | null;
  mutuelleUrl: string | null;
  createdAt: Date;
}

export interface Address {
  id: string;
  clientId: string;
  label: string;
  street: string;
  city: string;
  postalCode: string;
  lat: number;
  lng: number;
  isDefault: boolean;
}

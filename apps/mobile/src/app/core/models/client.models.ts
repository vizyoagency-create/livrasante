// ─── Client Profile ──────────────────────────────────────────

export interface ClientProfile {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  carteVitaleUrl: string | null;
  mutuelleUrl: string | null;
  createdAt: string;
  addresses: Address[];
  user: {
    id: string;
    email: string;
    displayName: string;
    phone: string | null;
    role: string;
  };
}

export interface UpdateClientProfileData {
  firstName?: string;
  lastName?: string;
  phone?: string;
  carteVitaleUrl?: string;
  mutuelleUrl?: string;
}

// ─── Addresses ───────────────────────────────────────────────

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

export interface CreateAddressData {
  label: string;
  street: string;
  city: string;
  postalCode: string;
  lat?: number;
  lng?: number;
  isDefault?: boolean;
}

export interface UpdateAddressData {
  label?: string;
  street?: string;
  city?: string;
  postalCode?: string;
  lat?: number;
  lng?: number;
  isDefault?: boolean;
}

// ─── Pharmacy ────────────────────────────────────────────────

export interface PharmacyNearby {
  id: string;
  name: string;
  address: string;
  city: string;
  postalCode: string;
  lat: number;
  lng: number;
  phone: string | null;
  isOnline: boolean;
  openingHours: OpeningHours | null;
  coverImageUrl: string | null;
  distance: number; // in meters
}

export interface PharmacyDetail {
  id: string;
  name: string;
  address: string;
  city: string;
  postalCode: string;
  lat: number;
  lng: number;
  phone: string | null;
  isOnline: boolean;
  isValidated: boolean;
  openingHours: OpeningHours | null;
  coverImageUrl: string | null;
  createdAt: string;
}

export interface OpeningHours {
  [day: string]: { open: string; close: string } | null;
}

// ─── Matched Product (search results) ───────────────────────

export interface MatchedProduct {
  id: string;
  name: string;
  price: number;
}

export interface PharmacyWithProduct extends PharmacyNearby {
  matchedProduct: MatchedProduct;
}

// ─── Products ────────────────────────────────────────────────

export interface Product {
  id: string;
  name: string;
  description: string | null;
  category: string;
  price: number;
  imageUrl: string | null;
  inStock: boolean;
}

export interface PaginatedProducts {
  data: Product[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

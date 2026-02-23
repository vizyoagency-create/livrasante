export enum OrderStatus {
  CREATED = 'CREATED',
  PENDING_PHARMACY = 'PENDING_PHARMACY',
  ACCEPTED = 'ACCEPTED',
  REFUSED = 'REFUSED',
  READY = 'READY',
  DRIVER_ASSIGNED = 'DRIVER_ASSIGNED',
  PICKED_UP = 'PICKED_UP',
  IN_DELIVERY = 'IN_DELIVERY',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED',
}

export interface OrderClient {
  id: string;
  firstName: string | null;
  lastName: string | null;
  carteVitaleUrl: string | null;
  mutuelleUrl: string | null;
  user: { displayName: string; phone: string | null };
}

export interface OrderAddress {
  id: string;
  street: string;
  city: string;
  postalCode: string;
  lat: number;
  lng: number;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string | null;
  label: string;
  quantity: number;
  unitPrice: number;
  isOrdonnance: boolean;
  product?: { id: string; name: string; imageUrl: string | null } | null;
}

export interface OrderPharmacy {
  id: string;
  name: string;
  address: string;
  city: string;
  lat?: number;
  lng?: number;
}

export interface OrderDriver {
  id: string;
  firstName: string;
  lastName: string;
  vehicleType: string;
  user?: { phone: string | null };
}

export interface OrderPayment {
  id: string;
  stripePaymentId: string;
  amount: number;
  platformFee: number;
  driverPayout: number;
  pharmacyPayout: number;
  status: string;
}

export interface OrderReview {
  id: string;
  rating: number;
  comment: string | null;
}

export interface OrderMessage {
  id: string;
  content: string;
  imageUrl: string | null;
  isRead: boolean;
  createdAt: string;
  sender: { id: string; displayName: string; role: string };
}

export interface Order {
  id: string;
  clientId: string;
  pharmacyId: string;
  driverId: string | null;
  addressId: string;
  status: OrderStatus;
  ordonnanceUrl: string | null;
  healthFormData: Record<string, unknown> | null;
  totalAmount: number;
  deliveryFee: number;
  platformFee: number;
  refusalReason: string | null;
  cancelReason: string | null;
  deliveredAt: string | null;
  createdAt: string;
  updatedAt: string;
  // Relations (populated by include)
  items: OrderItem[];
  client?: OrderClient;
  address?: OrderAddress;
  pharmacy?: OrderPharmacy;
  driver?: OrderDriver | null;
  payment?: OrderPayment | null;
  review?: OrderReview | null;
  messages?: OrderMessage[];
}

export interface OrdersResponse {
  data: Order[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface OrderStats {
  pending: number;
  accepted: number;
  ready: number;
  deliveredToday: number;
  totalToday: number;
  refusedToday: number;
}

export const STATUS_LABELS: Record<OrderStatus, string> = {
  [OrderStatus.CREATED]: 'Créée',
  [OrderStatus.PENDING_PHARMACY]: 'En attente',
  [OrderStatus.ACCEPTED]: 'Acceptée',
  [OrderStatus.REFUSED]: 'Refusée',
  [OrderStatus.READY]: 'Prête',
  [OrderStatus.DRIVER_ASSIGNED]: 'Livreur assigné',
  [OrderStatus.PICKED_UP]: 'Récupérée',
  [OrderStatus.IN_DELIVERY]: 'En livraison',
  [OrderStatus.DELIVERED]: 'Livrée',
  [OrderStatus.CANCELLED]: 'Annulée',
};

export const STATUS_COLORS: Record<OrderStatus, string> = {
  [OrderStatus.CREATED]: 'bg-gray-100 text-gray-700',
  [OrderStatus.PENDING_PHARMACY]: 'bg-orange-100 text-orange-700',
  [OrderStatus.ACCEPTED]: 'bg-blue-100 text-blue-700',
  [OrderStatus.REFUSED]: 'bg-red-100 text-red-700',
  [OrderStatus.READY]: 'bg-green-100 text-green-700',
  [OrderStatus.DRIVER_ASSIGNED]: 'bg-indigo-100 text-indigo-700',
  [OrderStatus.PICKED_UP]: 'bg-purple-100 text-purple-700',
  [OrderStatus.IN_DELIVERY]: 'bg-cyan-100 text-cyan-700',
  [OrderStatus.DELIVERED]: 'bg-emerald-100 text-emerald-700',
  [OrderStatus.CANCELLED]: 'bg-red-100 text-red-600',
};

// ─── Order ───────────────────────────────────────────────────

export enum OrderStatus {
  CREATED = 'CREATED',
  PENDING_PHARMACY = 'PENDING_PHARMACY',
  ACCEPTED = 'ACCEPTED',
  READY = 'READY',
  DRIVER_ASSIGNED = 'DRIVER_ASSIGNED',
  PICKED_UP = 'PICKED_UP',
  IN_DELIVERY = 'IN_DELIVERY',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED',
  REFUSED = 'REFUSED',
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string | null;
  label: string;
  quantity: number;
  unitPrice: number;
  isOrdonnance: boolean;
}

export interface OrderSummary {
  id: string;
  status: OrderStatus;
  ordonnanceUrl: string | null;
  totalAmount: number;
  deliveryFee: number;
  platformFee: number;
  createdAt: string;
  pharmacy: { id: string; name: string; address: string; city: string };
  address: { id: string; label: string; street: string; city: string; postalCode: string };
  items: OrderItem[];
}

export interface OrderDetail extends OrderSummary {
  healthFormData: Record<string, unknown> | null;
  cancelReason: string | null;
  refusalReason: string | null;
  deliveredAt: string | null;
  driver: { id: string; firstName: string; vehicleType: string } | null;
}

export interface PaginatedOrders {
  data: OrderSummary[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

// ─── Create Order ────────────────────────────────────────────

export interface CreateOrderData {
  pharmacyId: string;
  addressId: string;
  ordonnanceUrl?: string;
  healthFormData?: Record<string, unknown>;
  items?: CreateOrderItemData[];
}

export interface CreateOrderItemData {
  productId?: string;
  label: string;
  quantity: number;
  unitPrice: number;
  isOrdonnance?: boolean;
}

// ─── Delivery Fee ────────────────────────────────────────────

export interface DeliveryFeeResult {
  distance: number;
  deliveryFee: number;
  outOfRange: boolean;
}

// ─── Cart ────────────────────────────────────────────────────

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string | null;
}

// ─── Health Form ─────────────────────────────────────────────

export interface HealthFormData {
  allergies: string;
  currentTreatments: string;
  pregnant: boolean;
  medicalHistory: string;
}

// ─── Status Labels ───────────────────────────────────────────

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  [OrderStatus.CREATED]: 'Créée',
  [OrderStatus.PENDING_PHARMACY]: 'En attente pharmacie',
  [OrderStatus.ACCEPTED]: 'Acceptée',
  [OrderStatus.READY]: 'Prête',
  [OrderStatus.DRIVER_ASSIGNED]: 'Livreur assigné',
  [OrderStatus.PICKED_UP]: 'Récupérée',
  [OrderStatus.IN_DELIVERY]: 'En livraison',
  [OrderStatus.DELIVERED]: 'Livrée',
  [OrderStatus.CANCELLED]: 'Annulée',
  [OrderStatus.REFUSED]: 'Refusée',
};

export const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  [OrderStatus.CREATED]: 'primary',
  [OrderStatus.PENDING_PHARMACY]: 'warning',
  [OrderStatus.ACCEPTED]: 'success',
  [OrderStatus.READY]: 'success',
  [OrderStatus.DRIVER_ASSIGNED]: 'tertiary',
  [OrderStatus.PICKED_UP]: 'tertiary',
  [OrderStatus.IN_DELIVERY]: 'secondary',
  [OrderStatus.DELIVERED]: 'success',
  [OrderStatus.CANCELLED]: 'danger',
  [OrderStatus.REFUSED]: 'danger',
};

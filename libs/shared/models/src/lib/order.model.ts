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
  deliveredAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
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

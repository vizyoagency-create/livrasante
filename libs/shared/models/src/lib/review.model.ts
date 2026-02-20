export interface Review {
  id: string;
  orderId: string;
  clientId: string;
  driverId: string;
  rating: number;
  comment: string | null;
  createdAt: Date;
}

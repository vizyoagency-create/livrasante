export interface Payment {
  id: string;
  orderId: string;
  stripePaymentId: string;
  amount: number;
  platformFee: number;
  driverPayout: number;
  pharmacyPayout: number;
  status: string;
  createdAt: Date;
}

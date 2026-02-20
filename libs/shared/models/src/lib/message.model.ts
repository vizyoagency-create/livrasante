export interface Message {
  id: string;
  orderId: string;
  senderId: string;
  content: string;
  isRead: boolean;
  createdAt: Date;
}

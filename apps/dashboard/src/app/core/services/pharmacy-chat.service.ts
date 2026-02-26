import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

export interface ChatMessage {
  id: string;
  orderId: string;
  senderId: string;
  content: string;
  imageUrl: string | null;
  isRead: boolean;
  createdAt: string;
  sender: {
    id: string;
    displayName: string;
    role: string;
  };
}

@Injectable({ providedIn: 'root' })
export class PharmacyChatService {
  private readonly api = inject(ApiService);

  getMessages(orderId: string): Observable<ChatMessage[]> {
    return this.api.get<ChatMessage[]>(`/orders/${orderId}/messages`);
  }

  sendMessage(
    orderId: string,
    content: string,
    imageUrl?: string
  ): Observable<ChatMessage> {
    const body: Record<string, string> = { content };
    if (imageUrl) body['imageUrl'] = imageUrl;
    return this.api.post<ChatMessage>(
      `/orders/${orderId}/messages`,
      body
    );
  }

  markAsRead(orderId: string): Observable<{ updated: number }> {
    return this.api.patch<{ updated: number }>(
      `/orders/${orderId}/messages/read`
    );
  }
}

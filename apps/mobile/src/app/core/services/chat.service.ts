import { inject, Injectable } from '@angular/core';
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
  sender: { id: string; displayName: string; role: string };
}

@Injectable({ providedIn: 'root' })
export class ChatApiService {
  private readonly api = inject(ApiService);

  getMessages(orderId: string): Observable<ChatMessage[]> {
    return this.api.get<ChatMessage[]>(`/orders/${orderId}/messages`);
  }

  sendMessage(orderId: string, content: string, imageUrl?: string): Observable<ChatMessage> {
    return this.api.post<ChatMessage>(`/orders/${orderId}/messages`, {
      content,
      imageUrl,
    });
  }

  markAsRead(orderId: string): Observable<{ updated: number }> {
    return this.api.patch<{ updated: number }>(`/orders/${orderId}/messages/read`, {});
  }
}

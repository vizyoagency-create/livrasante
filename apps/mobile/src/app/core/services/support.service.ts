import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { StorageService } from './storage.service';
import { environment } from '../../../environments/environment';
import {
  SupportThread,
  SupportThreadDetail,
  SupportSettings,
  SupportCategory,
} from '../models/support.models';

@Injectable({ providedIn: 'root' })
export class SupportService {
  private readonly api = inject(ApiService);
  private readonly storage = inject(StorageService);

  getSettings(): Observable<SupportSettings> {
    return this.api.get<SupportSettings>('/support/settings');
  }

  getMyThreads(): Observable<SupportThread[]> {
    return this.api.get<SupportThread[]>('/support/threads');
  }

  getThread(threadId: string): Observable<SupportThreadDetail> {
    return this.api.get<SupportThreadDetail>(`/support/threads/${threadId}`);
  }

  createThread(
    category: SupportCategory,
    initialMessage: string,
    orderId?: string,
  ): Observable<{ threadId: string }> {
    return this.api.post<{ threadId: string }>('/support/threads', {
      category,
      initialMessage,
      orderId,
    });
  }

  /**
   * Envoie un message et stream la réponse IA via SSE.
   * Utilise fetch() natif car HttpClient ne supporte pas le streaming SSE.
   */
  async sendMessageStreaming(
    threadId: string,
    content: string,
    onChunk: (text: string) => void,
  ): Promise<void> {
    const token = await this.storage.getAccessToken();
    const response = await fetch(
      `${environment.apiUrl}/support/threads/${threadId}/messages`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ content }),
      },
    );

    if (!response.ok || !response.body) {
      throw new Error(`HTTP error ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.slice(6));
            if (data.type === 'chunk') {
              onChunk(data.text);
            }
            // 'done' and 'error' types handled by loop exit
          } catch {
            // Ignore parse errors for incomplete chunks
          }
        }
      }
    }
  }

  resolveThread(threadId: string): Observable<SupportThread> {
    return this.api.patch<SupportThread>(
      `/support/threads/${threadId}/resolve`,
    );
  }

  escalateThread(threadId: string): Observable<SupportThread> {
    return this.api.patch<SupportThread>(
      `/support/threads/${threadId}/escalate`,
    );
  }
}

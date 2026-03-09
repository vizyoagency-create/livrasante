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
  StreamResult,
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
    audioUrl?: string,
    duration?: number,
    transcription?: string,
  ): Observable<{ threadId: string; isVoice?: boolean }> {
    return this.api.post<{ threadId: string; isVoice?: boolean }>('/support/threads', {
      category,
      initialMessage,
      orderId,
      ...(audioUrl ? { audioUrl, duration, transcription } : {}),
    });
  }

  /**
   * Obtient la première réponse IA sans re-stocker le message user.
   * Utilisé après createThread pour éviter la duplication du message initial.
   */
  async getInitialAiResponse(
    threadId: string,
    onChunk: (text: string) => void,
  ): Promise<StreamResult> {
    const token = await this.storage.getAccessToken();
    const response = await fetch(
      `${environment.apiUrl}/support/threads/${threadId}/initial-response`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      },
    );

    if (!response.ok || !response.body) {
      throw new Error(`HTTP error ${response.status}`);
    }

    return this.readSseStream(response.body, onChunk);
  }

  /**
   * Envoie un message et stream la réponse IA via SSE.
   * Utilise fetch() natif car HttpClient ne supporte pas le streaming SSE.
   */
  async sendMessageStreaming(
    threadId: string,
    content: string,
    onChunk: (text: string) => void,
  ): Promise<StreamResult> {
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

    return this.readSseStream(response.body, onChunk);
  }

  uploadAudio(blob: Blob): Observable<{ url: string; key: string }> {
    const file = new File([blob], 'voice-message.webm', { type: 'audio/webm' });
    return this.api.upload<{ url: string; key: string }>('/upload/support-audio', file);
  }

  async sendVoiceMessage(
    threadId: string,
    audioUrl: string,
    duration: number,
    onChunk: (text: string) => void,
    transcription?: string,
  ): Promise<StreamResult> {
    const token = await this.storage.getAccessToken();
    const response = await fetch(
      `${environment.apiUrl}/support/threads/${threadId}/messages`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          content: '[Message vocal]',
          audioUrl,
          duration,
          transcription,
        }),
      },
    );

    if (!response.ok || !response.body) {
      throw new Error(`HTTP error ${response.status}`);
    }

    return this.readSseStream(response.body, onChunk);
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

  dismissThread(threadId: string): Observable<SupportThread> {
    return this.api.patch<SupportThread>(
      `/support/threads/${threadId}/dismiss`,
    );
  }

  // ─── Private helpers ────────────────────────────────

  private async readSseStream(
    body: ReadableStream<Uint8Array>,
    onChunk: (text: string) => void,
  ): Promise<StreamResult> {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    const result: StreamResult = {};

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
            } else if (data.type === 'auto_closed') {
              result.autoClosed = true;
              result.report = data.report;
            } else if (data.type === 'thread_closed') {
              result.threadClosed = true;
            } else if (data.type === 'admin_active') {
              result.adminActive = true;
            } else if (data.type === 'escalation_needed') {
              result.escalationNeeded = true;
            } else if (data.type === 'transcription') {
              result.transcription = data.text;
            }
          } catch {
            // Ignore parse errors for incomplete chunks
          }
        }
      }
    }

    return result;
  }
}

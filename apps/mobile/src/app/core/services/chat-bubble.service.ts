import { Injectable, inject, signal, OnDestroy } from '@angular/core';
import { Subscription } from 'rxjs';
import { Preferences } from '@capacitor/preferences';
import { WebSocketService } from './websocket.service';

const STORAGE_KEY = 'livrasante_active_support_thread';

@Injectable({ providedIn: 'root' })
export class ChatBubbleService implements OnDestroy {
  private readonly wsService = inject(WebSocketService);

  readonly activeThreadId = signal<string | null>(null);
  readonly unreadCount = signal(0);
  readonly isVisible = signal(false);
  private readonly isChatOpen = signal(false);

  private subscriptions: Subscription[] = [];
  private initialized = false;

  /**
   * Initialize the chat bubble service.
   * Loads persisted thread ID and subscribes to WebSocket events.
   */
  async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    // Load persisted thread ID
    const { value } = await Preferences.get({ key: STORAGE_KEY });
    if (value) {
      this.activeThreadId.set(value);
      this.isVisible.set(true);
      // Join the WS room to receive updates
      this.wsService.joinSupportThread(value);
    }

    // Listen for new support messages
    this.subscriptions.push(
      this.wsService.supportNewMessage$.subscribe((data) => {
        const threadId = this.activeThreadId();
        if (!threadId || data.threadId !== threadId) return;
        // Only count messages from admin/assistant when user is NOT on the chat page
        if (data.message.role !== 'user' && !this.isChatOpen()) {
          this.unreadCount.update((c) => c + 1);
        }
      }),
    );

    // Listen for thread status changes and client chat toggle
    this.subscriptions.push(
      this.wsService.supportThreadUpdated$.subscribe((data) => {
        const threadId = this.activeThreadId();
        if (!threadId || data.threadId !== threadId) return;
        if (data.status === 'RESOLVED') {
          this.deactivate();
        }
        // Admin toggled client chat — just toggle visibility (keep WS room alive)
        if (data.clientChatEnabled === false) {
          this.isVisible.set(false);
          this.unreadCount.set(0);
        }
        if (data.clientChatEnabled === true) {
          this.isVisible.set(true);
        }
      }),
    );
  }

  /**
   * Activate the chat bubble for a given thread.
   */
  activate(threadId: string): void {
    // Leave old room if switching threads
    const oldThread = this.activeThreadId();
    if (oldThread && oldThread !== threadId) {
      this.wsService.leaveSupportThread(oldThread);
    }
    this.activeThreadId.set(threadId);
    this.isVisible.set(true);
    this.unreadCount.set(0);
    this.wsService.joinSupportThread(threadId);
    Preferences.set({ key: STORAGE_KEY, value: threadId });
  }

  /**
   * Deactivate the chat bubble (thread resolved or escalated).
   */
  deactivate(): void {
    const threadId = this.activeThreadId();
    if (threadId) {
      this.wsService.leaveSupportThread(threadId);
    }
    this.activeThreadId.set(null);
    this.isVisible.set(false);
    this.unreadCount.set(0);
    Preferences.remove({ key: STORAGE_KEY });
  }

  /**
   * Reset unread count (when user opens the chat page).
   */
  resetUnread(): void {
    this.unreadCount.set(0);
  }

  /**
   * Mark the chat page as open/closed to suppress unread counting
   * while the user is actively viewing messages.
   */
  setChatOpen(open: boolean): void {
    this.isChatOpen.set(open);
    if (open) {
      this.unreadCount.set(0);
    }
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach((s) => s.unsubscribe());
  }
}

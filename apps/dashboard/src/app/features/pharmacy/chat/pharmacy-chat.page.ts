import {
  Component,
  OnInit,
  OnDestroy,
  AfterViewChecked,
  inject,
  signal,
  ElementRef,
  ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  PharmacyChatService,
  ChatMessage,
} from '../../../core/services/pharmacy-chat.service';
import { WebSocketService } from '../../../core/services/websocket.service';
import { AuthService } from '../../../core/services/auth.service';

interface NewMessageEvent {
  orderId: string;
  message: {
    id: string;
    senderId: string;
    content: string;
    createdAt: string;
  };
}

@Component({
  selector: 'dash-pharmacy-chat',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="flex flex-col h-[calc(100vh-64px)]">
      <!-- Header -->
      <div
        class="flex items-center gap-3 px-6 py-4 bg-white border-b border-gray-100"
      >
        <a
          [routerLink]="['/pharmacy/orders', orderId]"
          class="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <svg
            class="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="2"
          >
            <path d="M15 19l-7-7 7-7" />
          </svg>
        </a>
        <div>
          <h1 class="text-lg font-semibold text-gray-900">
            Chat — Commande #{{ orderId.slice(0, 8) }}
          </h1>
          <p class="text-xs text-gray-500">
            @if (wsService.isConnected()) {
              <span class="inline-block w-1.5 h-1.5 rounded-full bg-green-500 mr-1"></span>
              Connecté en temps réel
            } @else {
              <span class="inline-block w-1.5 h-1.5 rounded-full bg-red-500 mr-1"></span>
              Déconnecté
            }
          </p>
        </div>
      </div>

      <!-- Messages area -->
      <div
        #messagesContainer
        class="flex-1 overflow-y-auto px-6 py-4 space-y-3 bg-gray-50"
      >
        @if (isLoading()) {
          <div class="text-center text-gray-500 py-10">
            Chargement des messages...
          </div>
        } @else if (messages().length === 0) {
          <div class="text-center text-gray-400 py-10">
            <p class="text-3xl mb-2">💬</p>
            <p class="text-sm">
              Aucun message pour cette commande.
            </p>
            <p class="text-xs mt-1">
              Envoyez un message au client ci-dessous.
            </p>
          </div>
        } @else {
          @for (msg of messages(); track msg.id) {
            <div
              class="flex"
              [class]="isSelf(msg) ? 'justify-end' : 'justify-start'"
            >
              <div
                class="max-w-md rounded-xl px-4 py-2.5 shadow-sm"
                [class]="
                  isSelf(msg)
                    ? 'bg-primary-600 text-white rounded-br-sm'
                    : 'bg-white text-gray-900 border border-gray-100 rounded-bl-sm'
                "
              >
                <!-- Sender label for others -->
                @if (!isSelf(msg)) {
                  <p
                    class="text-xs font-semibold mb-0.5"
                    [class]="
                      isSelf(msg) ? 'text-primary-200' : 'text-primary-600'
                    "
                  >
                    {{ msg.sender.displayName }}
                    <span class="font-normal text-gray-400 ml-1">{{
                      getRoleLabel(msg.sender.role)
                    }}</span>
                  </p>
                }

                <!-- Message content -->
                <p class="text-sm whitespace-pre-wrap break-words">
                  {{ msg.content }}
                </p>

                <!-- Image if any -->
                @if (msg.imageUrl) {
                  <img
                    [src]="msg.imageUrl"
                    alt="Image"
                    class="mt-2 rounded-lg max-w-full max-h-48 object-cover"
                  />
                }

                <!-- Time + read status -->
                <div
                  class="flex items-center justify-end gap-1 mt-1"
                  [class]="isSelf(msg) ? 'text-primary-200' : 'text-gray-400'"
                >
                  <span class="text-[10px]">
                    {{ formatTime(msg.createdAt) }}
                  </span>
                  @if (isSelf(msg)) {
                    <span class="text-[10px]">
                      {{ msg.isRead ? '✓✓' : '✓' }}
                    </span>
                  }
                </div>
              </div>
            </div>
          }
        }
      </div>

      <!-- Input footer -->
      <div class="px-6 py-4 bg-white border-t border-gray-100">
        <form (ngSubmit)="send()" class="flex items-center gap-3">
          <input
            type="text"
            [(ngModel)]="newMessage"
            name="message"
            placeholder="Écrire un message..."
            class="flex-1 border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
            autocomplete="off"
          />
          <button
            type="submit"
            [disabled]="!newMessage.trim() || isSending()"
            class="px-4 py-2.5 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
          >
            @if (isSending()) {
              Envoi...
            } @else {
              Envoyer
            }
          </button>
        </form>
      </div>
    </div>
  `,
})
export class PharmacyChatPage implements OnInit, OnDestroy, AfterViewChecked {
  private readonly route = inject(ActivatedRoute);
  private readonly chatService = inject(PharmacyChatService);
  readonly wsService = inject(WebSocketService);
  private readonly authService = inject(AuthService);

  @ViewChild('messagesContainer') messagesContainer!: ElementRef;

  readonly messages = signal<ChatMessage[]>([]);
  readonly isLoading = signal(true);
  readonly isSending = signal(false);

  newMessage = '';
  orderId = '';
  private currentUserId = '';
  private shouldScrollToBottom = false;

  ngOnInit(): void {
    this.orderId = this.route.snapshot.paramMap.get('orderId') ?? '';
    this.currentUserId = this.authService.getCurrentUser()?.localId ?? '';

    // Connect WebSocket if needed
    this.wsService.connect();
    this.wsService.joinOrder(this.orderId);

    // Listen for new messages
    this.wsService.on<NewMessageEvent>('new-message', (data) => {
      if (data.orderId !== this.orderId) return;

      // Dedup: check if message already exists
      const exists = this.messages().some((m) => m.id === data.message.id);
      if (exists) return;

      // Build a ChatMessage from the WS event
      const msg: ChatMessage = {
        id: data.message.id,
        orderId: data.orderId,
        senderId: data.message.senderId,
        content: data.message.content,
        imageUrl: null,
        isRead: false,
        createdAt: data.message.createdAt,
        sender: {
          id: data.message.senderId,
          displayName: '',
          role: '',
        },
      };

      this.messages.set([...this.messages(), msg]);
      this.shouldScrollToBottom = true;

      // Mark as read if from someone else
      if (data.message.senderId !== this.currentUserId) {
        this.chatService.markAsRead(this.orderId).subscribe();
      }
    });

    this.loadMessages();
  }

  ngAfterViewChecked(): void {
    if (this.shouldScrollToBottom) {
      this.scrollToBottom();
      this.shouldScrollToBottom = false;
    }
  }

  ngOnDestroy(): void {
    this.wsService.leaveOrder(this.orderId);
    this.wsService.off('new-message');
  }

  isSelf(msg: ChatMessage): boolean {
    return msg.senderId === this.currentUserId;
  }

  getRoleLabel(role: string): string {
    switch (role) {
      case 'CLIENT':
        return 'Client';
      case 'PHARMACY':
        return 'Pharmacien';
      case 'DRIVER':
        return 'Livreur';
      case 'ADMIN':
        return 'Admin';
      default:
        return '';
    }
  }

  formatTime(dateStr: string): string {
    const date = new Date(dateStr);
    return date.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  send(): void {
    const content = this.newMessage.trim();
    if (!content || this.isSending()) return;

    this.isSending.set(true);
    this.newMessage = '';

    this.chatService.sendMessage(this.orderId, content).subscribe({
      next: (msg) => {
        // Dedup: only add if not already present (WebSocket may have beaten HTTP)
        const exists = this.messages().some((m) => m.id === msg.id);
        if (!exists) {
          this.messages.set([...this.messages(), msg]);
          this.shouldScrollToBottom = true;
        }
        this.isSending.set(false);
      },
      error: () => {
        this.isSending.set(false);
      },
    });
  }

  private loadMessages(): void {
    this.isLoading.set(true);

    this.chatService.getMessages(this.orderId).subscribe({
      next: (msgs) => {
        this.messages.set(msgs);
        this.isLoading.set(false);
        this.shouldScrollToBottom = true;

        // Mark as read
        this.chatService.markAsRead(this.orderId).subscribe();
      },
      error: () => this.isLoading.set(false),
    });
  }

  private scrollToBottom(): void {
    try {
      const el = this.messagesContainer?.nativeElement;
      if (el) {
        el.scrollTop = el.scrollHeight;
      }
    } catch {
      // ignore
    }
  }
}

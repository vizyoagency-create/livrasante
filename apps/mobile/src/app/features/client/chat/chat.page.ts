import {
  Component,
  inject,
  signal,
  OnInit,
  OnDestroy,
  ViewChild,
  ElementRef,
  AfterViewChecked,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonBackButton,
  IonButtons,
  IonIcon,
  IonSpinner,
  IonFooter,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { sendOutline, imageOutline } from 'ionicons/icons';
import { Subscription } from 'rxjs';
import { ChatApiService, ChatMessage } from '../../../core/services/chat.service';
import { WebSocketService, NewMessageEvent } from '../../../core/services/websocket.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    IonContent,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonBackButton,
    IonButtons,
    IonIcon,
    IonSpinner,
    IonFooter,
  ],
  template: `
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start">
          <ion-back-button [defaultHref]="'/client/order/' + orderId" />
        </ion-buttons>
        <ion-title>Conversation</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="chat-content">
      @if (isLoading()) {
        <div class="loading-center">
          <ion-spinner name="crescent" color="primary" />
        </div>
      }

      <div class="messages-container" #messagesContainer>
        @for (msg of messages(); track msg.id) {
          <div class="message-wrapper" [class.mine]="msg.senderId === currentUserId()" [class.theirs]="msg.senderId !== currentUserId()">
            @if (msg.senderId !== currentUserId()) {
              <div class="sender-name">{{ msg.sender.displayName }} · {{ getRoleLabel(msg.sender.role) }}</div>
            }
            <div class="message-bubble">
              @if (msg.imageUrl) {
                <img [src]="msg.imageUrl" alt="Image" class="message-image" />
              }
              <p class="message-text">{{ msg.content }}</p>
              <div class="message-meta">
                <span class="message-time">{{ msg.createdAt | date:'HH:mm' }}</span>
                @if (msg.senderId === currentUserId()) {
                  <span class="read-status">{{ msg.isRead ? '✓✓' : '✓' }}</span>
                }
              </div>
            </div>
          </div>
        }

        @if (!isLoading() && messages().length === 0) {
          <div class="empty-state">
            <p>Aucun message pour le moment.</p>
            <p>Envoyez un message au pharmacien ou au livreur.</p>
          </div>
        }
      </div>
    </ion-content>

    <ion-footer class="chat-footer">
      <div class="input-bar">
        <input
          type="text"
          [(ngModel)]="newMessage"
          placeholder="Écrire un message..."
          (keyup.enter)="send()"
          class="message-input"
        />
        <button class="send-btn" (click)="send()" [disabled]="!newMessage.trim()">
          <ion-icon name="send-outline" />
        </button>
      </div>
    </ion-footer>
  `,
  styles: [`
    .loading-center { display: flex; justify-content: center; padding: 3rem 0; }

    .chat-content { --background: #f0f0f0; }

    .messages-container {
      display: flex; flex-direction: column; gap: 6px;
      padding: 1rem; min-height: 100%;
    }

    .message-wrapper { display: flex; flex-direction: column; max-width: 80%; }
    .message-wrapper.mine { align-self: flex-end; align-items: flex-end; }
    .message-wrapper.theirs { align-self: flex-start; align-items: flex-start; }

    .sender-name {
      font-size: 0.7rem; color: var(--ion-color-medium);
      margin-bottom: 2px; padding-left: 8px;
    }

    .message-bubble {
      padding: 8px 12px; border-radius: 16px;
      max-width: 100%; word-wrap: break-word;
    }
    .mine .message-bubble {
      background: var(--ion-color-primary);
      color: #fff;
      border-bottom-right-radius: 4px;
    }
    .theirs .message-bubble {
      background: #fff;
      color: var(--ion-color-dark);
      border-bottom-left-radius: 4px;
    }

    .message-text { margin: 0; font-size: 0.95rem; line-height: 1.4; }

    .message-image {
      max-width: 200px; border-radius: 8px; margin-bottom: 4px;
      display: block;
    }

    .message-meta {
      display: flex; align-items: center; gap: 4px;
      justify-content: flex-end; margin-top: 2px;
    }
    .message-time { font-size: 0.65rem; opacity: 0.7; }
    .read-status { font-size: 0.7rem; }
    .mine .read-status { color: rgba(255,255,255,0.8); }

    .empty-state {
      text-align: center; color: var(--ion-color-medium);
      padding: 3rem 1rem; font-size: 0.9rem;
    }
    .empty-state p { margin: 0.25rem 0; }

    .chat-footer {
      background: #fff;
      border-top: 1px solid var(--ion-color-light-shade);
    }
    .input-bar {
      display: flex; align-items: center; gap: 8px;
      padding: 8px 12px;
    }
    .message-input {
      flex: 1; border: 1px solid var(--ion-color-light-shade);
      border-radius: 20px; padding: 10px 16px;
      font-size: 0.95rem; outline: none;
      background: var(--ion-color-light);
    }
    .message-input:focus { border-color: var(--ion-color-primary); }
    .send-btn {
      width: 42px; height: 42px; border-radius: 50%;
      background: var(--ion-color-primary); color: #fff;
      border: none; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      font-size: 1.2rem;
    }
    .send-btn:disabled { opacity: 0.4; cursor: default; }
  `],
})
export class ChatPage implements OnInit, OnDestroy, AfterViewChecked {
  private readonly route = inject(ActivatedRoute);
  private readonly chatApi = inject(ChatApiService);
  private readonly wsService = inject(WebSocketService);
  private readonly authService = inject(AuthService);

  @ViewChild('messagesContainer') messagesContainer!: ElementRef<HTMLDivElement>;

  readonly messages = signal<ChatMessage[]>([]);
  readonly isLoading = signal(true);
  readonly currentUserId = signal('');

  newMessage = '';
  orderId = '';

  private subs: Subscription[] = [];
  private shouldScrollToBottom = false;

  constructor() {
    addIcons({ sendOutline, imageOutline });
  }

  ngOnInit(): void {
    this.orderId = this.route.snapshot.paramMap.get('orderId') || '';
    const user = this.authService.currentUser();
    if (user) {
      this.currentUserId.set(user.localId);
    }

    this.loadMessages();
    this.setupWebSocket();
  }

  ngAfterViewChecked(): void {
    if (this.shouldScrollToBottom) {
      this.scrollToBottom();
      this.shouldScrollToBottom = false;
    }
  }

  ngOnDestroy(): void {
    this.wsService.leaveOrder(this.orderId);
    this.subs.forEach((s) => s.unsubscribe());
  }

  send(): void {
    const content = this.newMessage.trim();
    if (!content) return;

    this.newMessage = '';
    this.chatApi.sendMessage(this.orderId, content).subscribe({
      next: (msg) => {
        // WebSocket may have already added this message — avoid duplicates
        const alreadyExists = this.messages().some((m) => m.id === msg.id);
        if (!alreadyExists) {
          this.messages.update((msgs) => [...msgs, msg]);
          this.shouldScrollToBottom = true;
        }
      },
    });
  }

  getRoleLabel(role: string): string {
    const labels: Record<string, string> = {
      CLIENT: 'Client',
      PHARMACY: 'Pharmacien',
      DRIVER: 'Livreur',
      ADMIN: 'Admin',
    };
    return labels[role] || role;
  }

  private loadMessages(): void {
    this.isLoading.set(true);
    this.chatApi.getMessages(this.orderId).subscribe({
      next: (msgs) => {
        this.messages.set(msgs);
        this.isLoading.set(false);
        this.shouldScrollToBottom = true;
        // Mark as read
        this.chatApi.markAsRead(this.orderId).subscribe();
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }

  private setupWebSocket(): void {
    this.wsService.connect();
    this.wsService.joinOrder(this.orderId);

    this.subs.push(
      this.wsService.newMessage$.subscribe((event: NewMessageEvent) => {
        if (event.orderId !== this.orderId) return;
        // Avoid duplicating messages we sent ourselves
        const exists = this.messages().some((m) => m.id === event.message.id);
        if (!exists) {
          this.messages.update((msgs) => [
            ...msgs,
            {
              id: event.message.id,
              orderId: event.orderId,
              senderId: event.message.senderId,
              content: event.message.content,
              imageUrl: null,
              isRead: false,
              createdAt: event.message.createdAt,
              sender: { id: event.message.senderId, displayName: '', role: '' },
            },
          ]);
          this.shouldScrollToBottom = true;
          // Mark incoming as read
          this.chatApi.markAsRead(this.orderId).subscribe();
        }
      }),
    );
  }

  private scrollToBottom(): void {
    const el = this.messagesContainer?.nativeElement;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }
}

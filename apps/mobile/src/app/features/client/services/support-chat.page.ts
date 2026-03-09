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
import { Location } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { firstValueFrom, Subscription } from 'rxjs';
import { IconComponent } from '@livrasante/ui';
import { LsPageComponent, LsSpinnerComponent } from '../../../shared/components';
import { SupportService } from '../../../core/services/support.service';
import { WebSocketService } from '../../../core/services/websocket.service';
import { SupportMessage, SupportCategory } from '../../../core/models/support.models';

@Component({
  selector: 'app-support-chat',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    IconComponent,
    LsPageComponent,
    LsSpinnerComponent,
  ],
  template: `
    <app-ls-page>
      <div class="chat-page">
        <!-- ═══ Header ═══ -->
        <div class="chat__header">
          <div class="header__safe-area"></div>
          <div class="header__row">
            <button class="header__back" (click)="goBack()" type="button">
              <ui-icon name="arrow-back" size="sm" />
            </button>
            <div class="header__avatar">
              <ui-icon name="service" size="sm" />
            </div>
            <div class="header__info">
              <h1 class="header__title">Assistant LivraSanté</h1>
              <span class="header__badge">{{ getCategoryLabel() }}</span>
            </div>
          </div>
        </div>

        <!-- ═══ Messages ═══ -->
        <div class="chat__messages" #messagesContainer>
          @if (isLoading()) {
            <div class="chat__loading">
              <app-ls-spinner size="md" />
            </div>
          } @else {
            @for (msg of messages(); track msg.id) {
              <div
                class="message"
                [class.message--user]="msg.role === 'user'"
                [class.message--assistant]="msg.role === 'assistant'"
                [class.message--admin]="msg.role === 'admin'"
              >
                @if (msg.role === 'assistant') {
                  <div class="message__avatar message__avatar--ai">
                    <ui-icon name="robot" size="sm" />
                  </div>
                }
                @if (msg.role === 'admin') {
                  <div class="message__avatar message__avatar--admin">
                    <ui-icon name="headset" size="sm" />
                  </div>
                }
                <div>
                  @if (msg.role === 'admin') {
                    <span class="message__label message__label--admin">CONSEILLER</span>
                  }
                  <div class="message__bubble">
                    <p class="message__text">{{ msg.content }}</p>
                    <span class="message__time">{{ msg.createdAt | date:'HH:mm' }}</span>
                  </div>
                </div>
              </div>
            }

            <!-- Streaming AI message -->
            @if (isAiTyping()) {
              <div class="message message--assistant">
                <div class="message__avatar message__avatar--ai">
                  <ui-icon name="robot" size="sm" />
                </div>
                <div class="message__bubble">
                  @if (aiStreamingText()) {
                    <p class="message__text">{{ aiStreamingText() }}</p>
                  } @else {
                    <div class="typing-indicator">
                      <span class="typing-dot"></span>
                      <span class="typing-dot"></span>
                      <span class="typing-dot"></span>
                    </div>
                  }
                </div>
              </div>
            }

            <!-- Admin takeover banner -->
            @if (adminActive()) {
              <div class="admin-takeover">
                <ui-icon name="headset" size="md" />
                <p>Un conseiller humain a pris en charge votre demande. Il vous répondra directement dans ce chat.</p>
              </div>
            }

            <!-- Auto-closure banner -->
            @if (threadClosed()) {
              <div class="resolution-done">
                <ui-icon name="service" size="md" />
                <p>Cette conversation a été clôturée automatiquement. Un rapport a été généré pour notre équipe.</p>
              </div>
            }

            <!-- Resolution banner (manual) -->
            @if (!threadClosed() && !showResolution() && !isAiTyping() && messages().length >= 4) {
              <div class="resolution-banner">
                <p class="resolution__text">Problème résolu ?</p>
                <div class="resolution__actions">
                  <button class="resolution__btn resolution__btn--yes" type="button" (click)="resolveThread()">
                    Oui, merci
                  </button>
                  <button class="resolution__btn resolution__btn--no" type="button" (click)="escalateThread()">
                    Non, escalader
                  </button>
                </div>
              </div>
            }

            @if (showResolution()) {
              <div class="resolution-done">
                <ui-icon name="check-circle" size="md" />
                <p>Merci pour votre retour ! Un rapport a été généré.</p>
              </div>
            }
          }
        </div>

        <!-- ═══ Input Bar ═══ -->
        @if (!showResolution() && !threadClosed()) {
          <div class="chat__input-bar">
            <input
              class="input__field"
              type="text"
              placeholder="Votre message..."
              [(ngModel)]="newMessage"
              (keydown.enter)="send()"
              (input)="onTyping()"
              [disabled]="isAiTyping() || isCreatingThread()"
              inputmode="text"
            />
            <button
              class="input__send"
              type="button"
              (click)="send()"
              [disabled]="!newMessage.trim() || isAiTyping() || isCreatingThread()"
            >
              <ui-icon name="send" size="sm" />
            </button>
          </div>
        }
      </div>
    </app-ls-page>
  `,
  styles: [
    `
      :host ::ng-deep ion-content {
        --background: var(--ls-surface-secondary);
      }

      .chat-page {
        display: flex;
        flex-direction: column;
        height: 100%;
        min-height: 100%;
      }

      /* ═══ Header ═══ */
      .chat__header {
        background: linear-gradient(135deg, #5b21b6, #7c3aed);
        padding: 0 var(--ls-space-4) var(--ls-space-3);
        flex-shrink: 0;
      }

      .header__safe-area {
        height: env(safe-area-inset-top, 0px);
      }

      .header__row {
        display: flex;
        align-items: center;
        gap: var(--ls-space-3);
        padding: var(--ls-space-3) 0 0;
      }

      .header__back {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 36px;
        height: 36px;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.2);
        border: none;
        color: #ffffff;
        cursor: pointer;
        flex-shrink: 0;
        -webkit-tap-highlight-color: transparent;
        backdrop-filter: blur(4px);
        transition: background var(--ls-transition-fast);
      }

      .header__back:active {
        background: rgba(255, 255, 255, 0.35);
      }

      .header__avatar {
        width: 36px;
        height: 36px;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.2);
        display: flex;
        align-items: center;
        justify-content: center;
        color: #ffffff;
        flex-shrink: 0;
      }

      .header__info {
        flex: 1;
        min-width: 0;
      }

      .header__title {
        font-family: 'Montserrat', 'Inter', sans-serif;
        font-weight: var(--ls-font-bold);
        font-size: var(--ls-text-sm);
        color: #ffffff;
        margin: 0;
      }

      .header__badge {
        display: inline-block;
        margin-top: 2px;
        padding: 1px 8px;
        background: rgba(255, 255, 255, 0.2);
        border-radius: 999px;
        font-size: 10px;
        font-weight: var(--ls-font-medium);
        color: rgba(255, 255, 255, 0.9);
      }

      /* ═══ Messages ═══ */
      .chat__messages {
        flex: 1;
        overflow-y: auto;
        padding: var(--ls-space-4);
        display: flex;
        flex-direction: column;
        gap: var(--ls-space-3);
      }

      .chat__loading {
        display: flex;
        align-items: center;
        justify-content: center;
        flex: 1;
      }

      /* ─── Message ─── */
      .message {
        display: flex;
        gap: var(--ls-space-2);
        max-width: 85%;
        animation: msg-appear 0.2s ease-out;
      }

      @keyframes msg-appear {
        from { opacity: 0; transform: translateY(8px); }
        to { opacity: 1; transform: translateY(0); }
      }

      .message--user {
        align-self: flex-end;
        flex-direction: row-reverse;
      }

      .message--assistant {
        align-self: flex-start;
      }

      .message--admin {
        align-self: flex-start;
      }

      .message__avatar {
        width: 28px;
        height: 28px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #ffffff;
        flex-shrink: 0;
        margin-top: 2px;
      }

      .message__avatar--ai {
        background: linear-gradient(135deg, #5b21b6, #7c3aed);
      }

      .message__avatar--admin {
        background: linear-gradient(135deg, #059669, #10B981);
      }

      .message__label {
        display: block;
        font-family: var(--ls-font-family);
        font-size: 9px;
        font-weight: var(--ls-font-bold);
        letter-spacing: 0.5px;
        text-transform: uppercase;
        margin-bottom: 2px;
        padding-left: 2px;
      }

      .message__label--admin {
        color: #059669;
      }

      .message__bubble {
        padding: var(--ls-space-3) var(--ls-space-3);
        border-radius: var(--ls-radius-lg);
        position: relative;
      }

      .message--user .message__bubble {
        background: linear-gradient(135deg, #5b21b6, #7c3aed);
        color: #ffffff;
        border-bottom-right-radius: var(--ls-radius-sm);
      }

      .message--assistant .message__bubble {
        background: var(--ls-surface-elevated);
        color: var(--ls-gray-800);
        border-bottom-left-radius: var(--ls-radius-sm);
        box-shadow: var(--ls-shadow-sm);
      }

      .message--admin .message__bubble {
        background: rgba(16, 185, 129, 0.08);
        color: var(--ls-gray-800);
        border: 1px solid rgba(16, 185, 129, 0.2);
        border-bottom-left-radius: var(--ls-radius-sm);
      }

      .message__text {
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-sm);
        line-height: var(--ls-leading-base);
        margin: 0;
        white-space: pre-wrap;
        word-break: break-word;
      }

      .message__time {
        display: block;
        font-size: 10px;
        margin-top: var(--ls-space-1);
        opacity: 0.6;
      }

      .message--user .message__time {
        text-align: right;
      }

      /* ─── Typing Indicator ─── */
      .typing-indicator {
        display: flex;
        gap: 4px;
        padding: var(--ls-space-1) 0;
      }

      .typing-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--ls-gray-400);
        animation: typing-bounce 1.4s ease-in-out infinite;
      }

      .typing-dot:nth-child(2) {
        animation-delay: 0.2s;
      }

      .typing-dot:nth-child(3) {
        animation-delay: 0.4s;
      }

      @keyframes typing-bounce {
        0%, 60%, 100% { transform: translateY(0); }
        30% { transform: translateY(-6px); }
      }

      /* ─── Resolution Banner ─── */
      .resolution-banner {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--ls-space-3);
        padding: var(--ls-space-4);
        background: var(--ls-surface-elevated);
        border-radius: var(--ls-radius-lg);
        box-shadow: var(--ls-shadow-sm);
        margin-top: var(--ls-space-2);
        animation: msg-appear 0.3s ease-out;
      }

      .resolution__text {
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-sm);
        font-weight: var(--ls-font-semibold);
        color: var(--ls-gray-700);
        margin: 0;
      }

      .resolution__actions {
        display: flex;
        gap: var(--ls-space-3);
      }

      .resolution__btn {
        padding: var(--ls-space-2) var(--ls-space-4);
        border-radius: var(--ls-radius-md);
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-sm);
        font-weight: var(--ls-font-semibold);
        cursor: pointer;
        border: none;
        -webkit-tap-highlight-color: transparent;
        transition: transform var(--ls-transition-fast);
      }

      .resolution__btn:active {
        transform: scale(0.95);
      }

      .resolution__btn--yes {
        background: linear-gradient(135deg, #1B7A4A, #10B981);
        color: #ffffff;
      }

      .resolution__btn--no {
        background: rgba(124, 58, 237, 0.1);
        color: #7c3aed;
        border: 1px solid rgba(124, 58, 237, 0.2);
      }

      /* ─── Resolution Done ─── */
      .resolution-done {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--ls-space-2);
        padding: var(--ls-space-5);
        text-align: center;
        color: var(--ls-primary-500);
        animation: msg-appear 0.3s ease-out;
      }

      .resolution-done p {
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-sm);
        color: var(--ls-gray-600);
        margin: 0;
      }

      /* ─── Admin Takeover Banner ─── */
      .admin-takeover {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--ls-space-2);
        padding: var(--ls-space-4);
        text-align: center;
        color: #059669;
        background: rgba(16, 185, 129, 0.08);
        border: 1px solid rgba(16, 185, 129, 0.2);
        border-radius: var(--ls-radius-lg);
        animation: msg-appear 0.3s ease-out;
        margin-top: var(--ls-space-2);
      }

      .admin-takeover p {
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-sm);
        color: var(--ls-gray-600);
        margin: 0;
      }

      /* ═══ Input Bar ═══ */
      .chat__input-bar {
        display: flex;
        align-items: center;
        gap: var(--ls-space-2);
        padding: var(--ls-space-3) var(--ls-space-4);
        padding-bottom: calc(var(--ls-space-3) + env(safe-area-inset-bottom, 0px));
        background: var(--ls-surface-elevated);
        border-top: 1px solid var(--ls-gray-100);
        flex-shrink: 0;
      }

      .input__field {
        flex: 1;
        padding: var(--ls-space-3) var(--ls-space-4);
        border: 1px solid var(--ls-gray-200);
        border-radius: 999px;
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-sm);
        color: var(--ls-gray-800);
        background: var(--ls-surface-secondary);
        outline: none;
        transition: border-color var(--ls-transition-fast);
      }

      .input__field:focus {
        border-color: #7c3aed;
      }

      .input__field::placeholder {
        color: var(--ls-gray-400);
      }

      .input__field:disabled {
        opacity: 0.6;
      }

      .input__send {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: linear-gradient(135deg, #5b21b6, #7c3aed);
        color: #ffffff;
        border: none;
        cursor: pointer;
        flex-shrink: 0;
        -webkit-tap-highlight-color: transparent;
        transition: transform var(--ls-transition-fast),
          opacity var(--ls-transition-fast);
      }

      .input__send:active {
        transform: scale(0.9);
      }

      .input__send:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      /* ═══ Dark Mode ═══ */
      @media (prefers-color-scheme: dark) {
        .chat__header {
          background: linear-gradient(135deg, #3b1470, #5b21b6);
        }

        .message--assistant .message__bubble {
          color: var(--ls-gray-100);
          box-shadow: 0 1px 4px rgba(0, 0, 0, 0.2);
        }

        .typing-dot {
          background: var(--ls-gray-500);
        }

        .chat__input-bar {
          border-top-color: rgba(255, 255, 255, 0.06);
        }

        .input__field {
          border-color: rgba(255, 255, 255, 0.1);
          color: var(--ls-gray-100);
        }

        .input__field:focus {
          border-color: #a78bfa;
        }

        .input__field::placeholder {
          color: var(--ls-gray-500);
        }

        .resolution-banner {
          box-shadow: 0 1px 4px rgba(0, 0, 0, 0.2);
        }

        .resolution__text {
          color: var(--ls-gray-200);
        }

        .resolution__btn--no {
          background: rgba(124, 58, 237, 0.15);
          border-color: rgba(124, 58, 237, 0.3);
          color: #a78bfa;
        }

        .resolution-done p {
          color: var(--ls-gray-400);
        }

        .message--admin .message__bubble {
          background: rgba(16, 185, 129, 0.12);
          border-color: rgba(16, 185, 129, 0.25);
          color: var(--ls-gray-100);
        }

        .message__label--admin {
          color: #34d399;
        }

        .admin-takeover {
          background: rgba(16, 185, 129, 0.12);
          border-color: rgba(16, 185, 129, 0.25);
          color: #34d399;
        }

        .admin-takeover p {
          color: var(--ls-gray-400);
        }
      }
    `,
  ],
})
export class SupportChatPage implements OnInit, OnDestroy, AfterViewChecked {
  @ViewChild('messagesContainer') messagesContainer!: ElementRef<HTMLDivElement>;

  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);
  private readonly supportService = inject(SupportService);
  private readonly wsService = inject(WebSocketService);

  readonly messages = signal<SupportMessage[]>([]);
  readonly isLoading = signal(true);
  readonly isAiTyping = signal(false);
  readonly aiStreamingText = signal('');
  readonly showResolution = signal(false);
  readonly threadClosed = signal(false);
  readonly adminActive = signal(false);
  readonly threadId = signal('');
  readonly category = signal<SupportCategory>('OTHER');
  readonly pendingCategory = signal<SupportCategory | null>(null);
  readonly isCreatingThread = signal(false);

  newMessage = '';
  private shouldScrollToBottom = false;
  private subscriptions: Subscription[] = [];
  private typingTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('threadId') ?? '';
    if (id) {
      // Existing thread mode
      this.threadId.set(id);
      this.loadThread();
      this.setupWebSocket(id);
    } else {
      // Lazy mode — thread will be created on first message
      const category = (this.route.snapshot.queryParamMap.get('category') as SupportCategory) || 'OTHER';
      this.pendingCategory.set(category);
      this.category.set(category);
      this.isLoading.set(false);
    }
  }

  ngAfterViewChecked(): void {
    if (this.shouldScrollToBottom) {
      this.scrollToBottom();
      this.shouldScrollToBottom = false;
    }
  }

  ngOnDestroy(): void {
    const id = this.threadId();
    if (id) {
      this.wsService.leaveSupportThread(id);
    }
    this.subscriptions.forEach((s) => s.unsubscribe());
  }

  goBack(): void {
    this.location.back();
  }

  onTyping(): void {
    if (this.typingTimer) return; // Already debouncing
    const id = this.threadId();
    if (!id) return;
    this.wsService.emitSupportTyping(id);
    this.typingTimer = setTimeout(() => {
      this.typingTimer = null;
    }, 3000);
  }

  getCategoryLabel(): string {
    const labels: Record<SupportCategory, string> = {
      ORDER: 'Commande',
      DELIVERY: 'Livraison',
      PAYMENT: 'Paiement',
      ACCOUNT: 'Compte',
      OTHER: 'Général',
    };
    return labels[this.category()] ?? 'Support';
  }

  async send(): Promise<void> {
    const content = this.newMessage.trim();
    if (!content || this.isAiTyping() || this.isCreatingThread()) return;

    this.newMessage = '';

    // Lazy mode: create thread on first message
    if (this.pendingCategory()) {
      await this.createThreadAndSend(content);
      return;
    }

    // Add user message to UI immediately
    this.messages.update((msgs) => [
      ...msgs,
      {
        id: 'temp-' + Date.now(),
        threadId: this.threadId(),
        role: 'user' as const,
        content,
        createdAt: new Date().toISOString(),
      },
    ]);
    this.shouldScrollToBottom = true;

    // Start AI streaming
    this.isAiTyping.set(true);
    this.aiStreamingText.set('');

    try {
      const result = await this.supportService.sendMessageStreaming(
        this.threadId(),
        content,
        (chunk) => {
          this.aiStreamingText.update((text) => text + chunk);
          this.shouldScrollToBottom = true;
        },
      );

      // Streaming complete — add full AI message
      const fullResponse = this.aiStreamingText();
      if (fullResponse) {
        this.messages.update((msgs) => [
          ...msgs,
          {
            id: 'ai-' + Date.now(),
            threadId: this.threadId(),
            role: 'assistant' as const,
            content: fullResponse,
            createdAt: new Date().toISOString(),
          },
        ]);
      }

      // Handle admin takeover, auto-closure or thread closed
      if (result.adminActive) {
        this.adminActive.set(true);
        this.shouldScrollToBottom = true;
      } else if (result.autoClosed) {
        this.threadClosed.set(true);
      } else if (result.threadClosed) {
        this.threadClosed.set(true);
        this.messages.update((msgs) => [
          ...msgs,
          {
            id: 'system-closed-' + Date.now(),
            threadId: this.threadId(),
            role: 'assistant' as const,
            content:
              'Le nombre maximum de messages a été atteint. Cette conversation est maintenant clôturée.',
            createdAt: new Date().toISOString(),
          },
        ]);
      }
    } catch {
      this.messages.update((msgs) => [
        ...msgs,
        {
          id: 'error-' + Date.now(),
          threadId: this.threadId(),
          role: 'assistant' as const,
          content: 'Désolé, une erreur est survenue. Veuillez réessayer.',
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      this.isAiTyping.set(false);
      this.aiStreamingText.set('');
      this.shouldScrollToBottom = true;
    }
  }

  resolveThread(): void {
    this.supportService.resolveThread(this.threadId()).subscribe({
      next: () => {
        this.showResolution.set(true);
        this.shouldScrollToBottom = true;
      },
    });
  }

  escalateThread(): void {
    this.supportService.escalateThread(this.threadId()).subscribe({
      next: () => {
        this.messages.update((msgs) => [
          ...msgs,
          {
            id: 'system-' + Date.now(),
            threadId: this.threadId(),
            role: 'assistant' as const,
            content:
              'Votre demande a été transférée à notre équipe support. Un conseiller vous contactera dans les plus brefs délais.',
            createdAt: new Date().toISOString(),
          },
        ]);
        this.showResolution.set(true);
        this.shouldScrollToBottom = true;
      },
    });
  }

  private async createThreadAndSend(content: string): Promise<void> {
    this.isCreatingThread.set(true);
    const pending = this.pendingCategory();
    if (!pending) return;
    const category = pending;

    // Add user message to UI immediately
    this.messages.update((msgs) => [
      ...msgs,
      {
        id: 'temp-' + Date.now(),
        threadId: '',
        role: 'user' as const,
        content,
        createdAt: new Date().toISOString(),
      },
    ]);
    this.shouldScrollToBottom = true;

    try {
      const response = await firstValueFrom(
        this.supportService.createThread(category, content),
      );

      // Thread created — switch to normal mode
      this.threadId.set(response.threadId);
      this.pendingCategory.set(null);
      this.isCreatingThread.set(false);

      // Update URL without navigation
      this.location.replaceState(`/client/services/chat/${response.threadId}`);

      // Setup WebSocket for real-time updates
      this.setupWebSocket(response.threadId);

      // Trigger initial AI response
      this.triggerInitialAiResponse();
    } catch {
      this.isCreatingThread.set(false);
      this.messages.update((msgs) => [
        ...msgs,
        {
          id: 'error-' + Date.now(),
          threadId: '',
          role: 'assistant' as const,
          content: 'Désolé, une erreur est survenue lors de la création du ticket. Veuillez réessayer.',
          createdAt: new Date().toISOString(),
        },
      ]);
    }
  }

  private loadThread(): void {
    this.supportService.getThread(this.threadId()).subscribe({
      next: (thread) => {
        this.category.set(thread.category);
        this.messages.set(thread.messages);
        this.isLoading.set(false);
        this.shouldScrollToBottom = true;

        if (thread.status === 'RESOLVED' || thread.status === 'ESCALATED') {
          this.showResolution.set(true);
        }

        // If thread was just created and has only user message, trigger first AI response
        if (
          thread.messages.length === 1 &&
          thread.messages[0].role === 'user' &&
          thread.status === 'OPEN'
        ) {
          this.triggerInitialAiResponse();
        }
      },
      error: () => {
        this.isLoading.set(false);
      },
    });
  }

  private async triggerInitialAiResponse(): Promise<void> {
    this.isAiTyping.set(true);
    this.aiStreamingText.set('');

    try {
      const result = await this.supportService.getInitialAiResponse(
        this.threadId(),
        (chunk) => {
          this.aiStreamingText.update((text) => text + chunk);
          this.shouldScrollToBottom = true;
        },
      );

      const fullResponse = this.aiStreamingText();
      if (fullResponse) {
        this.messages.update((msgs) => [
          ...msgs,
          {
            id: 'ai-init-' + Date.now(),
            threadId: this.threadId(),
            role: 'assistant' as const,
            content: fullResponse,
            createdAt: new Date().toISOString(),
          },
        ]);
      }

      if (result.adminActive) {
        this.adminActive.set(true);
      } else if (result.autoClosed || result.threadClosed) {
        this.threadClosed.set(true);
      }
    } catch {
      // Silently handle initial response failure
    } finally {
      this.isAiTyping.set(false);
      this.aiStreamingText.set('');
      this.shouldScrollToBottom = true;
    }
  }

  private setupWebSocket(threadId: string): void {
    if (!threadId) return;

    this.wsService.connect();
    this.wsService.joinSupportThread(threadId);

    // Listen for new messages (admin or AI messages via WS)
    this.subscriptions.push(
      this.wsService.supportNewMessage$.subscribe((data) => {
        if (data.threadId !== threadId) return;
        // Skip own user messages (already added optimistically)
        // Skip AI messages (already handled locally via SSE streaming)
        if (data.message.role === 'user' || data.message.role === 'assistant') return;
        // Dedup by message id
        if (this.messages().some((m) => m.id === data.message.id)) return;
        this.messages.update((msgs) => [...msgs, data.message]);
        this.shouldScrollToBottom = true;

        // If admin sends a message, show takeover banner
        if (data.message.role === 'admin') {
          this.adminActive.set(true);
        }
      }),
    );

    // Listen for thread status changes (resolved)
    this.subscriptions.push(
      this.wsService.supportThreadUpdated$.subscribe((data) => {
        if (data.threadId !== threadId) return;
        if (data.status === 'RESOLVED') {
          this.showResolution.set(true);
          this.shouldScrollToBottom = true;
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

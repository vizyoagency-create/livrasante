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
import { ChatBubbleService } from '../../../core/services/chat-bubble.service';
import { SupportMessage, SupportCategory } from '../../../core/models/support.models';
import { MarkdownPipe } from '../../../shared/pipes/markdown.pipe';

@Component({
  selector: 'app-support-chat',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    IconComponent,
    LsPageComponent,
    LsSpinnerComponent,
    MarkdownPipe,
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
            @if (chatEndState() === 'active') {
              <button class="header__close" (click)="showCloseDialog.set(true)" type="button">
                <ui-icon name="close" size="sm" />
              </button>
            }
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
                    @if (msg.audioUrl) {
                      <div class="audio-player">
                        <button class="audio-player__btn" type="button" (click)="toggleAudio(msg.id, msg.audioUrl!)">
                          <ui-icon [name]="playingAudioId() === msg.id ? 'pause' : 'play'" size="sm" />
                        </button>
                        <div class="audio-player__info">
                          <div class="audio-player__bar">
                            <div class="audio-player__progress" [style.width.%]="playingAudioId() === msg.id ? audioProgress() : 0"></div>
                          </div>
                          <span class="audio-player__duration">{{ formatDuration(msg.duration ?? 0) }}</span>
                        </div>
                      </div>
                      @if (msg.transcription) {
                        <div class="transcription">
                          <span class="transcription__label">Transcription :</span>
                          <span class="transcription__text">{{ msg.transcription }}</span>
                        </div>
                      }
                    } @else {
                      <p class="message__text" [innerHTML]="msg.content | markdown"></p>
                    }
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
                    <p class="message__text" [innerHTML]="aiStreamingText() | markdown"></p>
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

            <!-- Admin takeover indicator (only when chat still active) -->
            @if (adminActive() && chatEndState() === 'active') {
              <div class="admin-takeover">
                <ui-icon name="headset" size="md" />
                <p>Un conseiller humain a pris en charge votre demande. Il vous répondra directement dans ce chat.</p>
              </div>
            }

            <!-- Resolution prompt -->
            @if (chatEndState() === 'active' && !adminActive() && !isAiTyping() && messages().length >= 4) {
              <div class="resolution-banner">
                <p class="resolution__text">Problème résolu ?</p>
                <div class="resolution__actions">
                  <button class="resolution__btn resolution__btn--yes" type="button" (click)="resolveThread()">
                    Oui, merci
                  </button>
                  <button class="resolution__btn resolution__btn--no" type="button" (click)="showEscalateDialog.set(true)">
                    Non, escalader
                  </button>
                </div>
              </div>
            }

            <!-- End state banner (single, mutually exclusive) -->
            @if (chatEndState() !== 'active') {
              <div class="resolution-done">
                @if (chatEndState() === 'chat_disabled') {
                  <ui-icon name="service" size="md" />
                  <p>Le chat est temporairement indisponible. Un conseiller traite ta demande, merci de patienter.</p>
                } @else if (chatEndState() === 'escalated') {
                  <ui-icon name="headset" size="md" />
                  <p>Ta demande a été transférée à un conseiller. Tu seras contacté(e) dans les plus brefs délais.</p>
                } @else {
                  <ui-icon name="check-circle" size="md" />
                  <p>La conversation est terminée. Nous allons analyser votre demande et vous recontacter rapidement si nécessaire.</p>
                }
              </div>
            }
          }
        </div>

        <!-- ═══ Input Bar ═══ -->
        @if (chatEndState() === 'active') {
          @if (isRecording()) {
            <!-- Recording Banner -->
            <div class="recording-bar">
              <button class="recording__cancel" type="button" (click)="cancelRecording()">
                <ui-icon name="close" size="sm" />
              </button>
              <div class="recording__indicator">
                <span class="recording__dot"></span>
                <span class="recording__timer">{{ formatDuration(recordingDuration()) }}</span>
              </div>
              <button class="recording__send" type="button" (click)="stopAndSendRecording()">
                <ui-icon name="send" size="sm" />
              </button>
            </div>
          } @else {
            <!-- Normal Input Bar -->
            <div class="chat__input-bar">
              <div class="input__toolbar">
                <button class="toolbar__btn" type="button" (click)="applyFormat('bold')" title="Gras">
                  <strong>B</strong>
                </button>
                <button class="toolbar__btn toolbar__btn--italic" type="button" (click)="applyFormat('italic')" title="Italique">
                  <em>I</em>
                </button>
              </div>
              <div class="input__row">
                <textarea
                  #messageInput
                  class="input__field"
                  rows="1"
                  placeholder="Votre message..."
                  [(ngModel)]="newMessage"
                  (keydown)="onKeyDown($event)"
                  (input)="autoResize($event); onTyping()"
                  [disabled]="isAiTyping() || isCreatingThread()"
                  inputmode="text"
                ></textarea>
                @if (newMessage.trim()) {
                  <button
                    class="input__send"
                    type="button"
                    (click)="send()"
                    [disabled]="isAiTyping() || isCreatingThread()"
                  >
                    <ui-icon name="send" size="sm" />
                  </button>
                } @else {
                  <button
                    class="input__send input__send--mic"
                    type="button"
                    (click)="startRecording()"
                    [disabled]="isAiTyping() || isCreatingThread()"
                  >
                    <ui-icon name="microphone" size="sm" />
                  </button>
                }
              </div>
            </div>
          }
        }
      </div>

      <!-- ═══ Escalade Confirmation Dialog ═══ -->
      @if (showEscalateDialog()) {
        <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events -->
        <div class="dialog-backdrop" role="dialog" (click)="showEscalateDialog.set(false)">
          <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events -->
          <div class="dialog-card" role="document" (click)="$event.stopPropagation()">
            <div class="dialog-icon">
              <ui-icon name="headset" size="md" />
            </div>
            <h2 class="dialog-title">Transférer à un conseiller</h2>
            <p class="dialog-text">
              Ta demande sera transmise à un conseiller humain qui te contactera dans les plus brefs délais. L'assistant IA ne répondra plus.
            </p>
            <div class="dialog-actions">
              <button class="dialog-btn dialog-btn--cancel" type="button" (click)="showEscalateDialog.set(false)">
                Annuler
              </button>
              <button class="dialog-btn dialog-btn--confirm" type="button" (click)="confirmEscalate()">
                Oui, transférer
              </button>
            </div>
          </div>
        </div>
      }

      <!-- ═══ Close Confirmation Dialog ═══ -->
      @if (showCloseDialog()) {
        <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events -->
        <div class="dialog-backdrop" role="dialog" (click)="showCloseDialog.set(false)">
          <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events -->
          <div class="dialog-card dialog-card--wide" role="document" (click)="$event.stopPropagation()">
            <div class="dialog-icon">
              <ui-icon name="close" size="md" />
            </div>
            <h2 class="dialog-title">Que souhaites-tu faire ?</h2>
            <p class="dialog-text">
              Tu peux revenir à l'accueil tout en gardant la conversation ouverte, ou la clôturer définitivement.
            </p>
            <div class="close-options">
              <button class="close-option" type="button" (click)="leaveChat()">
                <div class="close-option__icon close-option__icon--back">
                  <ui-icon name="chevron-left" size="sm" />
                </div>
                <div class="close-option__content">
                  <span class="close-option__label">Retourner à l'accueil</span>
                  <span class="close-option__desc">La conversation reste ouverte. Tu pourras la reprendre plus tard.</span>
                </div>
              </button>
              <button class="close-option close-option--danger" type="button" (click)="dismissChat()">
                <div class="close-option__icon close-option__icon--close">
                  <ui-icon name="close" size="sm" />
                </div>
                <div class="close-option__content">
                  <span class="close-option__label">Clôturer la conversation</span>
                  <span class="close-option__desc">La conversation sera fermée définitivement. Tu pourras en ouvrir une nouvelle.</span>
                </div>
              </button>
            </div>
            <button class="dialog-btn-text" type="button" (click)="showCloseDialog.set(false)">
              Annuler
            </button>
          </div>
        </div>
      }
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

      .header__close {
        margin-left: auto;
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

      .header__close:active {
        background: rgba(255, 255, 255, 0.35);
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
        flex-direction: column;
        padding: var(--ls-space-2) var(--ls-space-4);
        padding-bottom: calc(var(--ls-space-2) + env(safe-area-inset-bottom, 0px));
        background: var(--ls-surface-elevated);
        border-top: 1px solid var(--ls-gray-100);
        flex-shrink: 0;
      }

      .input__toolbar {
        display: flex;
        gap: 2px;
        padding: 0 0 var(--ls-space-1);
      }

      .toolbar__btn {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 28px;
        height: 28px;
        border-radius: var(--ls-radius-sm);
        background: transparent;
        border: none;
        cursor: pointer;
        font-family: var(--ls-font-family);
        font-size: 13px;
        font-weight: var(--ls-font-bold);
        color: var(--ls-gray-500);
        -webkit-tap-highlight-color: transparent;
        transition: background var(--ls-transition-fast), color var(--ls-transition-fast);
      }

      .toolbar__btn:active {
        background: rgba(124, 58, 237, 0.1);
        color: #7c3aed;
      }

      .toolbar__btn--italic {
        font-style: italic;
      }

      .input__row {
        display: flex;
        align-items: flex-end;
        gap: var(--ls-space-2);
      }

      .input__field {
        flex: 1;
        padding: var(--ls-space-2) var(--ls-space-4);
        border: 1px solid var(--ls-gray-200);
        border-radius: var(--ls-radius-lg);
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-sm);
        line-height: 1.5;
        color: var(--ls-gray-800);
        background: var(--ls-surface-secondary);
        outline: none;
        resize: none;
        max-height: 120px;
        overflow-y: auto;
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

      /* ═══ Recording Bar ═══ */
      .recording-bar {
        display: flex;
        align-items: center;
        gap: var(--ls-space-3);
        padding: var(--ls-space-3) var(--ls-space-4);
        padding-bottom: calc(var(--ls-space-3) + env(safe-area-inset-bottom, 0px));
        background: rgba(239, 68, 68, 0.06);
        border-top: 1px solid rgba(239, 68, 68, 0.2);
        flex-shrink: 0;
        animation: msg-appear 0.2s ease-out;
      }

      .recording__cancel {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 36px;
        height: 36px;
        border-radius: 50%;
        background: rgba(239, 68, 68, 0.1);
        color: #ef4444;
        border: none;
        cursor: pointer;
        flex-shrink: 0;
        -webkit-tap-highlight-color: transparent;
      }

      .recording__indicator {
        flex: 1;
        display: flex;
        align-items: center;
        gap: var(--ls-space-2);
      }

      .recording__dot {
        width: 10px;
        height: 10px;
        border-radius: 50%;
        background: #ef4444;
        animation: recording-pulse 1.5s ease-in-out infinite;
      }

      @keyframes recording-pulse {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.4; transform: scale(0.8); }
      }

      .recording__timer {
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-sm);
        font-weight: var(--ls-font-semibold);
        color: #ef4444;
        font-variant-numeric: tabular-nums;
      }

      .recording__send {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: linear-gradient(135deg, #059669, #10B981);
        color: #ffffff;
        border: none;
        cursor: pointer;
        flex-shrink: 0;
        -webkit-tap-highlight-color: transparent;
        transition: transform var(--ls-transition-fast);
      }

      .recording__send:active {
        transform: scale(0.9);
      }

      /* ═══ Audio Player ═══ */
      .audio-player {
        display: flex;
        align-items: center;
        gap: var(--ls-space-2);
        min-width: 180px;
      }

      .audio-player__btn {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 32px;
        height: 32px;
        border-radius: 50%;
        background: rgba(124, 58, 237, 0.15);
        color: #7c3aed;
        border: none;
        cursor: pointer;
        flex-shrink: 0;
        -webkit-tap-highlight-color: transparent;
        transition: background var(--ls-transition-fast);
      }

      .message--user .audio-player__btn {
        background: rgba(255, 255, 255, 0.2);
        color: #ffffff;
      }

      .audio-player__info {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .audio-player__bar {
        height: 4px;
        background: rgba(124, 58, 237, 0.15);
        border-radius: 2px;
        overflow: hidden;
      }

      .message--user .audio-player__bar {
        background: rgba(255, 255, 255, 0.2);
      }

      .audio-player__progress {
        height: 100%;
        background: #7c3aed;
        border-radius: 2px;
        transition: width 0.1s linear;
      }

      .message--user .audio-player__progress {
        background: #ffffff;
      }

      .audio-player__duration {
        font-size: 10px;
        opacity: 0.7;
        font-variant-numeric: tabular-nums;
      }

      .transcription {
        margin-top: var(--ls-space-1);
        padding-top: var(--ls-space-1);
        border-top: 1px solid rgba(124, 58, 237, 0.2);
        font-size: 12px;
        line-height: 1.4;
      }

      .transcription__label {
        font-weight: 600;
        opacity: 0.7;
        display: block;
        margin-bottom: 2px;
      }

      .transcription__text {
        font-style: italic;
        opacity: 0.9;
      }

      .message--user .transcription {
        border-top-color: rgba(255, 255, 255, 0.2);
      }

      .input__send--mic {
        background: linear-gradient(135deg, var(--ls-gray-400), var(--ls-gray-500));
      }

      /* ═══ Escalade Dialog ═══ */
      .dialog-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.5);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 200;
        padding: var(--ls-space-4);
        animation: dialog-fadein 0.2s ease-out;
      }

      @keyframes dialog-fadein {
        from { opacity: 0; }
        to { opacity: 1; }
      }

      .dialog-card {
        background: var(--ls-surface-elevated);
        border-radius: var(--ls-radius-xl);
        padding: var(--ls-space-6);
        max-width: 340px;
        width: 100%;
        text-align: center;
        box-shadow: var(--ls-shadow-xl);
        animation: dialog-scalein 0.2s ease-out;
      }

      @keyframes dialog-scalein {
        from { opacity: 0; transform: scale(0.95); }
        to { opacity: 1; transform: scale(1); }
      }

      .dialog-icon {
        width: 48px;
        height: 48px;
        border-radius: 50%;
        background: rgba(124, 58, 237, 0.1);
        color: #7c3aed;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0 auto var(--ls-space-3);
      }

      .dialog-title {
        font-family: 'Montserrat', 'Inter', sans-serif;
        font-weight: var(--ls-font-bold);
        font-size: var(--ls-text-base);
        color: var(--ls-gray-800);
        margin: 0 0 var(--ls-space-2);
      }

      .dialog-text {
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-sm);
        color: var(--ls-gray-600);
        line-height: var(--ls-leading-relaxed);
        margin: 0 0 var(--ls-space-5);
      }

      .dialog-actions {
        display: flex;
        gap: var(--ls-space-3);
      }

      .dialog-btn {
        flex: 1;
        padding: var(--ls-space-3);
        border-radius: var(--ls-radius-md);
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-sm);
        font-weight: var(--ls-font-semibold);
        cursor: pointer;
        border: none;
        -webkit-tap-highlight-color: transparent;
        transition: transform var(--ls-transition-fast);
      }

      .dialog-btn:active {
        transform: scale(0.96);
      }

      .dialog-btn--cancel {
        background: var(--ls-gray-100);
        color: var(--ls-gray-600);
      }

      .dialog-btn--confirm {
        background: linear-gradient(135deg, #5b21b6, #7c3aed);
        color: #ffffff;
      }

      .dialog-card--wide {
        max-width: 360px;
      }

      .dialog-btn-text {
        background: none;
        border: none;
        color: var(--ls-gray-500);
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-sm);
        font-weight: var(--ls-font-medium);
        cursor: pointer;
        padding: var(--ls-space-2) var(--ls-space-4);
        margin-top: var(--ls-space-2);
        -webkit-tap-highlight-color: transparent;
      }

      .close-options {
        display: flex;
        flex-direction: column;
        gap: var(--ls-space-3);
        margin-bottom: var(--ls-space-2);
      }

      .close-option {
        display: flex;
        align-items: flex-start;
        gap: var(--ls-space-3);
        padding: var(--ls-space-3);
        border-radius: var(--ls-radius-lg);
        border: 1.5px solid var(--ls-gray-200);
        background: var(--ls-surface-elevated);
        cursor: pointer;
        text-align: left;
        transition: border-color var(--ls-transition-fast), background var(--ls-transition-fast);
        -webkit-tap-highlight-color: transparent;
      }

      .close-option:active {
        transform: scale(0.98);
      }

      .close-option:hover {
        border-color: #7c3aed;
        background: rgba(124, 58, 237, 0.04);
      }

      .close-option--danger:hover {
        border-color: #ef4444;
        background: rgba(239, 68, 68, 0.04);
      }

      .close-option__icon {
        width: 36px;
        height: 36px;
        min-width: 36px;
        border-radius: var(--ls-radius-md);
        display: flex;
        align-items: center;
        justify-content: center;
        margin-top: 2px;
      }

      .close-option__icon--back {
        background: rgba(124, 58, 237, 0.1);
        color: #7c3aed;
      }

      .close-option__icon--close {
        background: rgba(239, 68, 68, 0.1);
        color: #ef4444;
      }

      .close-option__content {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }

      .close-option__label {
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-sm);
        font-weight: var(--ls-font-semibold);
        color: var(--ls-gray-800);
      }

      .close-option__desc {
        font-family: var(--ls-font-family);
        font-size: var(--ls-text-xs);
        color: var(--ls-gray-500);
        line-height: var(--ls-leading-relaxed);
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

        .dialog-card {
          box-shadow: 0 4px 24px rgba(0, 0, 0, 0.4);
        }

        .dialog-title {
          color: var(--ls-gray-100);
        }

        .dialog-text {
          color: var(--ls-gray-400);
        }

        .dialog-icon {
          background: rgba(124, 58, 237, 0.2);
          color: #a78bfa;
        }

        .dialog-btn--cancel {
          background: rgba(255, 255, 255, 0.08);
          color: var(--ls-gray-300);
        }

        .dialog-btn-text {
          color: var(--ls-gray-500);
        }

        .close-option {
          border-color: rgba(255, 255, 255, 0.1);
          background: rgba(255, 255, 255, 0.04);
        }

        .close-option:hover {
          border-color: #a78bfa;
          background: rgba(124, 58, 237, 0.1);
        }

        .close-option--danger:hover {
          border-color: #f87171;
          background: rgba(239, 68, 68, 0.1);
        }

        .close-option__icon--back {
          background: rgba(124, 58, 237, 0.2);
          color: #a78bfa;
        }

        .close-option__icon--close {
          background: rgba(239, 68, 68, 0.15);
          color: #f87171;
        }

        .close-option__label {
          color: var(--ls-gray-100);
        }

        .close-option__desc {
          color: var(--ls-gray-400);
        }

        .recording-bar {
          background: rgba(239, 68, 68, 0.1);
          border-top-color: rgba(239, 68, 68, 0.25);
        }

        .audio-player__btn {
          background: rgba(167, 139, 250, 0.2);
          color: #a78bfa;
        }

        .audio-player__bar {
          background: rgba(167, 139, 250, 0.15);
        }

        .audio-player__progress {
          background: #a78bfa;
        }

        .transcription {
          border-top-color: rgba(167, 139, 250, 0.2);
        }
      }
    `,
  ],
})
export class SupportChatPage implements OnInit, OnDestroy, AfterViewChecked {
  @ViewChild('messagesContainer') messagesContainer!: ElementRef<HTMLDivElement>;
  @ViewChild('messageInput') messageInput!: ElementRef<HTMLTextAreaElement>;

  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);
  private readonly supportService = inject(SupportService);
  private readonly wsService = inject(WebSocketService);
  private readonly chatBubbleService = inject(ChatBubbleService);

  readonly messages = signal<SupportMessage[]>([]);
  readonly isLoading = signal(true);
  readonly isAiTyping = signal(false);
  readonly aiStreamingText = signal('');
  readonly chatEndState = signal<'active' | 'auto_closed' | 'resolved' | 'dismissed' | 'escalated' | 'chat_disabled' | 'admin_resolved'>('active');
  readonly adminActive = signal(false);
  readonly threadId = signal('');
  readonly category = signal<SupportCategory>('OTHER');
  readonly pendingCategory = signal<SupportCategory | null>(null);
  readonly isCreatingThread = signal(false);
  readonly showEscalateDialog = signal(false);
  readonly showCloseDialog = signal(false);
  readonly isRecording = signal(false);
  readonly recordingDuration = signal(0);
  readonly playingAudioId = signal<string | null>(null);
  readonly audioProgress = signal(0);

  newMessage = '';
  private shouldScrollToBottom = false;
  private subscriptions: Subscription[] = [];
  private typingTimer: ReturnType<typeof setTimeout> | null = null;
  private mediaRecorder: MediaRecorder | null = null;
  private recordingStream: MediaStream | null = null;
  private recordingInterval: ReturnType<typeof setInterval> | null = null;
  private recordingChunks: Blob[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private speechRecognition: any = null;
  private speechTranscript = '';
  private audioElement: HTMLAudioElement | null = null;

  ngOnInit(): void {
    // Mark chat as open to suppress unread counting while viewing
    this.chatBubbleService.setChatOpen(true);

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
      // Add welcome message as a real message so it persists through the conversation
      this.messages.set([{
        id: 'welcome',
        threadId: '',
        role: 'assistant' as const,
        content: 'Bonjour ! Je suis l\'assistant LivraSanté. Décris-moi ton problème et je ferai de mon mieux pour t\'aider.',
        createdAt: new Date().toISOString(),
      }]);
    }
  }

  ngAfterViewChecked(): void {
    if (this.shouldScrollToBottom) {
      this.scrollToBottom();
      this.shouldScrollToBottom = false;
    }
  }

  ngOnDestroy(): void {
    this.chatBubbleService.setChatOpen(false);
    const id = this.threadId();
    if (id && !this.chatBubbleService.isVisible()) {
      this.wsService.leaveSupportThread(id);
    }
    this.subscriptions.forEach((s) => s.unsubscribe());
    this.cleanupRecording();
    if (this.audioElement) {
      this.audioElement.pause();
      this.audioElement = null;
    }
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

  autoResize(event: Event): void {
    const textarea = event.target as HTMLTextAreaElement;
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
  }

  onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.send();
    }
  }

  applyFormat(format: 'bold' | 'italic'): void {
    const textarea = this.messageInput?.nativeElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const marker = format === 'bold' ? '**' : '*';
    const selectedText = this.newMessage.substring(start, end);

    if (selectedText) {
      this.newMessage =
        this.newMessage.substring(0, start) +
        marker + selectedText + marker +
        this.newMessage.substring(end);
      // Place cursor after the formatted text
      setTimeout(() => {
        textarea.selectionStart = start;
        textarea.selectionEnd = end + marker.length * 2;
        textarea.focus();
      });
    } else {
      this.newMessage =
        this.newMessage.substring(0, start) +
        marker + marker +
        this.newMessage.substring(end);
      // Place cursor between markers
      setTimeout(() => {
        const cursorPos = start + marker.length;
        textarea.selectionStart = cursorPos;
        textarea.selectionEnd = cursorPos;
        textarea.focus();
      });
    }
  }

  async send(): Promise<void> {
    const content = this.newMessage.trim();
    if (!content || this.isAiTyping() || this.isCreatingThread()) return;

    this.newMessage = '';
    // Reset textarea height after send
    const textarea = this.messageInput?.nativeElement;
    if (textarea) {
      textarea.style.height = 'auto';
    }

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

      // Streaming complete — add full AI message (strip [ESCALADE] tag if present)
      const fullResponse = this.aiStreamingText().replace(/\s*\[ESCALADE\]\s*/g, '').trim();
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

      // Handle admin takeover, auto-escalation, auto-closure or thread closed
      if (result.escalationNeeded) {
        this.adminActive.set(true);
        this.shouldScrollToBottom = true;
      } else if (result.adminActive) {
        this.adminActive.set(true);
        this.shouldScrollToBottom = true;
      } else if (result.autoClosed || result.threadClosed) {
        this.chatEndState.set('auto_closed');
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
        this.chatEndState.set('resolved');
        this.shouldScrollToBottom = true;
        this.chatBubbleService.deactivate();
      },
    });
  }

  // ─── Voice Recording ──────────────────────────────

  async startRecording(): Promise<void> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.recordingStream = stream;
      this.recordingChunks = [];

      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4';
      this.mediaRecorder = new MediaRecorder(stream, { mimeType });

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.recordingChunks.push(event.data);
        }
      };

      this.mediaRecorder.start();
      this.isRecording.set(true);
      this.recordingDuration.set(0);

      // Start speech recognition in parallel for transcription
      this.speechTranscript = '';
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const w = window as any;
      const SpeechRecognitionCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
      if (SpeechRecognitionCtor) {
        this.speechRecognition = new SpeechRecognitionCtor();
        this.speechRecognition.lang = 'fr-FR';
        this.speechRecognition.continuous = true;
        this.speechRecognition.interimResults = false;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        this.speechRecognition.onresult = (event: any) => {
          for (let i = event.resultIndex; i < event.results.length; i++) {
            if (event.results[i].isFinal) {
              this.speechTranscript += event.results[i][0].transcript + ' ';
            }
          }
        };
        this.speechRecognition.onerror = () => { /* ignore recognition errors */ };
        this.speechRecognition.start();
      }

      this.recordingInterval = setInterval(() => {
        this.recordingDuration.update((d) => d + 1);
      }, 1000);
    } catch {
      // User denied microphone or not available
    }
  }

  cancelRecording(): void {
    this.cleanupRecording();
    this.isRecording.set(false);
    this.recordingDuration.set(0);
  }

  async stopAndSendRecording(): Promise<void> {
    if (!this.mediaRecorder || this.mediaRecorder.state !== 'recording') return;

    const duration = this.recordingDuration();

    // Stop and collect audio data
    const audioBlob = await new Promise<Blob>((resolve) => {
      const recorder = this.mediaRecorder;
      if (!recorder) return;
      recorder.onstop = () => {
        const mimeType = recorder.mimeType || 'audio/webm';
        resolve(new Blob(this.recordingChunks, { type: mimeType }));
      };
      recorder.stop();
    });

    // Stop speech recognition and wait for final results via onend
    const transcription = await new Promise<string | undefined>((resolve) => {
      if (!this.speechRecognition) {
        resolve(this.speechTranscript.trim() || undefined);
        return;
      }
      const sr = this.speechRecognition;
      this.speechRecognition = null;
      let resolved = false;
      sr.onend = () => {
        if (!resolved) {
          resolved = true;
          resolve(this.speechTranscript.trim() || undefined);
        }
      };
      // Safety timeout (2s max) in case onend never fires
      setTimeout(() => {
        if (!resolved) {
          resolved = true;
          resolve(this.speechTranscript.trim() || undefined);
        }
      }, 2000);
      sr.stop();
    });

    this.cleanupRecording();
    this.isRecording.set(false);
    this.recordingDuration.set(0);

    // Upload audio
    try {
      const uploadResult = await firstValueFrom(
        this.supportService.uploadAudio(audioBlob),
      );

      // Add user voice message to UI
      this.messages.update((msgs) => [
        ...msgs,
        {
          id: 'temp-voice-' + Date.now(),
          threadId: this.threadId(),
          role: 'user' as const,
          content: '[Message vocal]',
          audioUrl: URL.createObjectURL(audioBlob),
          duration,
          transcription,
          createdAt: new Date().toISOString(),
        },
      ]);
      this.shouldScrollToBottom = true;

      // Lazy mode: create thread with audio metadata (no duplicate)
      if (this.pendingCategory()) {
        const pending = this.pendingCategory();
        if (!pending) return;
        this.isCreatingThread.set(true);
        const response = await firstValueFrom(
          this.supportService.createThread(
            pending,
            '[Message vocal]',
            undefined,
            uploadResult.url,
            duration,
            transcription,
          ),
        );
        this.threadId.set(response.threadId);

        // Update the optimistic voice message with the real threadId
        this.messages.update((msgs) =>
          msgs.map((m) =>
            m.id.startsWith('temp-voice-') && m.threadId === ''
              ? { ...m, threadId: response.threadId }
              : m,
          ),
        );

        this.pendingCategory.set(null);
        this.isCreatingThread.set(false);
        this.location.replaceState(`/client/services/chat/${response.threadId}`);
        this.chatBubbleService.activate(response.threadId);
        this.setupWebSocket(response.threadId);

        // Trigger initial AI response — backend handles transcription or system message
        this.triggerInitialAiResponse();
      } else {
        // Existing thread: send voice message normally
        this.isAiTyping.set(true);
        this.aiStreamingText.set('');
        const result = await this.supportService.sendVoiceMessage(
          this.threadId(),
          uploadResult.url,
          duration,
          (chunk) => {
            this.aiStreamingText.update((text) => text + chunk);
            this.shouldScrollToBottom = true;
          },
          transcription,
        );

        const fullResponse = this.aiStreamingText().replace(/\s*\[ESCALADE\]\s*/g, '').trim();
        if (fullResponse) {
          this.messages.update((msgs) => [
            ...msgs,
            {
              id: 'ai-voice-' + Date.now(),
              threadId: this.threadId(),
              role: 'assistant' as const,
              content: fullResponse,
              createdAt: new Date().toISOString(),
            },
          ]);
        }

        if (result.escalationNeeded) {
          this.adminActive.set(true);
        } else if (result.adminActive) {
          this.adminActive.set(true);
        } else if (result.autoClosed || result.threadClosed) {
          this.chatEndState.set('auto_closed');
        }
      }
    } catch {
      // Upload or send failed — show error
      this.messages.update((msgs) => [
        ...msgs,
        {
          id: 'error-voice-' + Date.now(),
          threadId: this.threadId(),
          role: 'assistant' as const,
          content: "Désolé, une erreur est survenue lors de l'envoi du message vocal.",
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      this.isAiTyping.set(false);
      this.aiStreamingText.set('');
      this.shouldScrollToBottom = true;
    }
  }

  private cleanupRecording(): void {
    if (this.recordingInterval) {
      clearInterval(this.recordingInterval);
      this.recordingInterval = null;
    }
    if (this.recordingStream) {
      this.recordingStream.getTracks().forEach((track) => track.stop());
      this.recordingStream = null;
    }
    if (this.speechRecognition) {
      this.speechRecognition.stop();
      this.speechRecognition = null;
    }
    this.mediaRecorder = null;
    this.recordingChunks = [];
  }

  // ─── Audio Playback ──────────────────────────────

  toggleAudio(messageId: string, audioUrl: string): void {
    if (this.playingAudioId() === messageId) {
      // Pause
      this.audioElement?.pause();
      this.playingAudioId.set(null);
      this.audioProgress.set(0);
      return;
    }

    // Stop any current playback
    if (this.audioElement) {
      this.audioElement.pause();
      this.audioElement = null;
    }

    this.audioElement = new Audio(audioUrl);
    this.playingAudioId.set(messageId);
    this.audioProgress.set(0);

    this.audioElement.ontimeupdate = () => {
      const el = this.audioElement;
      if (el && el.duration) {
        this.audioProgress.set((el.currentTime / el.duration) * 100);
      }
    };

    this.audioElement.onended = () => {
      this.playingAudioId.set(null);
      this.audioProgress.set(0);
      this.audioElement = null;
    };

    this.audioElement.play();
  }

  formatDuration(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  confirmEscalate(): void {
    this.showEscalateDialog.set(false);
    this.escalateThread();
  }

  leaveChat(): void {
    this.showCloseDialog.set(false);
    this.goBack();
  }

  dismissChat(): void {
    this.showCloseDialog.set(false);

    if (this.pendingCategory()) {
      // Lazy mode — no thread created, just navigate back
      this.chatBubbleService.deactivate();
      this.goBack();
      return;
    }

    this.supportService.dismissThread(this.threadId()).subscribe({
      next: () => {
        this.chatEndState.set('dismissed');
        this.chatBubbleService.deactivate();
        this.goBack();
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
              'Ta demande a été transférée à un conseiller. Tu seras contacté(e) dans les plus brefs délais.',
            createdAt: new Date().toISOString(),
          },
        ]);
        this.chatEndState.set('escalated');
        this.adminActive.set(true);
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

      // Activate chat bubble
      this.chatBubbleService.activate(response.threadId);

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
        // Prepend welcome message if the thread starts with a user message
        const msgs = [...thread.messages];
        if (msgs.length > 0 && msgs[0].role !== 'assistant') {
          msgs.unshift({
            id: 'welcome',
            threadId: thread.id,
            role: 'assistant' as const,
            content: 'Bonjour ! Je suis l\'assistant LivraSanté. Décris-moi ton problème et je ferai de mon mieux pour t\'aider.',
            createdAt: msgs[0].createdAt,
          });
        }
        this.messages.set(msgs);
        this.isLoading.set(false);
        this.shouldScrollToBottom = true;

        if (thread.status === 'RESOLVED') {
          this.chatEndState.set('resolved');
        } else if (thread.status === 'ESCALATED') {
          this.adminActive.set(true);
          this.chatBubbleService.activate(this.threadId());
        } else if (thread.status === 'OPEN') {
          this.chatBubbleService.activate(this.threadId());
        }

        // If admin disabled client chat (hide bubble but keep WS room)
        if (thread.clientChatEnabled === false) {
          this.chatEndState.set('chat_disabled');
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

      // Update optimistic voice message with transcription if available
      if (result.transcription) {
        this.messages.update((msgs) =>
          msgs.map((m) =>
            m.id.startsWith('temp-voice-') && !m.transcription
              ? { ...m, transcription: result.transcription }
              : m,
          ),
        );
      }

      const fullResponse = this.aiStreamingText().replace(/\s*\[ESCALADE\]\s*/g, '').trim();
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

      if (result.escalationNeeded) {
        this.adminActive.set(true);
        this.shouldScrollToBottom = true;
      } else if (result.adminActive) {
        this.adminActive.set(true);
      } else if (result.autoClosed || result.threadClosed) {
        this.chatEndState.set('auto_closed');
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
        // Skip system messages (already handled locally via SSE streaming)
        if (data.message.role === 'user' || data.message.role === 'assistant' || data.message.role === 'system') return;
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
        if (data.status === 'RESOLVED' && this.chatEndState() === 'active') {
          this.chatEndState.set('admin_resolved');
          this.shouldScrollToBottom = true;
        }
        if (data.clientChatEnabled === false) {
          this.chatEndState.set('chat_disabled');
        }
        if (data.clientChatEnabled === true && this.chatEndState() === 'chat_disabled') {
          this.chatEndState.set('active');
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

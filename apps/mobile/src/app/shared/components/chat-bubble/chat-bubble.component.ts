import {
  Component,
  inject,
  signal,
  OnInit,
  OnDestroy,
  computed,
} from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { IconComponent } from '@livrasante/ui';
import { ChatBubbleService } from '../../../core/services/chat-bubble.service';

@Component({
  selector: 'app-chat-bubble',
  standalone: true,
  imports: [IconComponent],
  template: `
    @if (shouldShow()) {
      <button
        class="chat-bubble"
        type="button"
        (click)="navigateToChat()"
        [class.chat-bubble--has-unread]="chatBubble.unreadCount() > 0"
      >
        <ui-icon name="chat" size="md" />
        @if (chatBubble.unreadCount() > 0) {
          <span class="chat-bubble__badge">{{ chatBubble.unreadCount() }}</span>
        }
      </button>
    }
  `,
  styles: [
    `
      .chat-bubble {
        position: fixed;
        bottom: calc(70px + env(safe-area-inset-bottom, 0px));
        right: var(--ls-space-4, 16px);
        z-index: 100;
        width: 56px;
        height: 56px;
        border-radius: 50%;
        background: linear-gradient(135deg, #5b21b6, #7c3aed);
        color: #ffffff;
        border: none;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 16px rgba(91, 33, 182, 0.35);
        -webkit-tap-highlight-color: transparent;
        animation: bubble-appear 0.3s ease-out;
        transition: transform 0.15s ease;
      }

      .chat-bubble:active {
        transform: scale(0.9);
      }

      @keyframes bubble-appear {
        from {
          opacity: 0;
          transform: scale(0.5);
        }
        to {
          opacity: 1;
          transform: scale(1);
        }
      }

      .chat-bubble__badge {
        position: absolute;
        top: -2px;
        right: -2px;
        min-width: 20px;
        height: 20px;
        padding: 0 5px;
        border-radius: 10px;
        background: #ef4444;
        color: #ffffff;
        font-size: 11px;
        font-weight: 700;
        display: flex;
        align-items: center;
        justify-content: center;
        animation: badge-pulse 2s ease-in-out infinite;
      }

      @keyframes badge-pulse {
        0%,
        100% {
          transform: scale(1);
        }
        50% {
          transform: scale(1.15);
        }
      }

      .chat-bubble--has-unread {
        animation: bubble-appear 0.3s ease-out,
          bubble-attention 2s ease-in-out 1s infinite;
      }

      @keyframes bubble-attention {
        0%,
        100% {
          box-shadow: 0 4px 16px rgba(91, 33, 182, 0.35);
        }
        50% {
          box-shadow: 0 4px 24px rgba(91, 33, 182, 0.6);
        }
      }

      @media (prefers-color-scheme: dark) {
        .chat-bubble {
          background: linear-gradient(135deg, #4c1d95, #6d28d9);
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
        }
      }
    `,
  ],
})
export class ChatBubbleComponent implements OnInit, OnDestroy {
  readonly chatBubble = inject(ChatBubbleService);
  private readonly router = inject(Router);

  private readonly isOnChatPage = signal(false);
  private routerSub: Subscription | null = null;

  readonly shouldShow = computed(() => {
    return (
      this.chatBubble.isVisible() &&
      !this.isOnChatPage()
    );
  });

  ngOnInit(): void {
    // Check current route
    this.checkRoute(this.router.url);

    // Listen for route changes
    this.routerSub = this.router.events
      .pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((event) => {
        this.checkRoute(event.urlAfterRedirects);
      });
  }

  ngOnDestroy(): void {
    this.routerSub?.unsubscribe();
  }

  navigateToChat(): void {
    const threadId = this.chatBubble.activeThreadId();
    if (threadId) {
      this.chatBubble.resetUnread();
      this.router.navigate(['/client/services/chat', threadId]);
    }
  }

  private checkRoute(url: string): void {
    this.isOnChatPage.set(url.startsWith('/client/services/chat'));
  }
}

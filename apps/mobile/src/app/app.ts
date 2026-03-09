import { Component, OnInit, inject } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';
import { ChatBubbleComponent } from './shared/components';
import { ChatBubbleService } from './core/services/chat-bubble.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [IonApp, IonRouterOutlet, ChatBubbleComponent],
  template: `
    <ion-app>
      <ion-router-outlet></ion-router-outlet>
      <app-chat-bubble />
    </ion-app>
  `,
})
export class App implements OnInit {
  private readonly chatBubbleService = inject(ChatBubbleService);

  ngOnInit(): void {
    const theme = localStorage.getItem('ls-theme');
    if (theme === 'dark') {
      document.documentElement.classList.add('force-dark');
    } else if (theme === 'light') {
      document.documentElement.classList.add('force-light');
    }

    // Initialize chat bubble (loads persisted thread from storage)
    this.chatBubbleService.init();
  }
}

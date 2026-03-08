import { Component, OnInit } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [IonApp, IonRouterOutlet],
  template: `
    <ion-app>
      <ion-router-outlet></ion-router-outlet>
    </ion-app>
  `,
})
export class App implements OnInit {
  ngOnInit(): void {
    const theme = localStorage.getItem('ls-theme');
    if (theme === 'dark') {
      document.documentElement.classList.add('force-dark');
    } else if (theme === 'light') {
      document.documentElement.classList.add('force-light');
    }
  }
}

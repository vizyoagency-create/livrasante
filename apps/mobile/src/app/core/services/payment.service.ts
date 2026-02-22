import { inject, Injectable, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { loadStripe, Stripe } from '@stripe/stripe-js';
import { ApiService } from './api.service';
import { environment } from '../../../environments/environment';

export interface PaymentIntentResult {
  clientSecret: string;
  paymentId: string;
}

@Injectable({ providedIn: 'root' })
export class PaymentService {
  private readonly api = inject(ApiService);

  private stripePromise: Promise<Stripe | null> | null = null;
  readonly isProcessing = signal(false);

  getStripe(): Promise<Stripe | null> {
    if (!this.stripePromise) {
      this.stripePromise = loadStripe(environment.stripePublicKey);
    }
    return this.stripePromise;
  }

  createPaymentIntent(orderId: string): Observable<PaymentIntentResult> {
    return this.api.post<PaymentIntentResult>('/payments/create-intent', { orderId });
  }

  confirmPayment(orderId: string): Observable<{ status: string }> {
    return this.api.post<{ status: string }>('/payments/confirm', { orderId });
  }
}

import { inject, Injectable, signal, computed } from '@angular/core';
import { StorageService } from './storage.service';
import { CartItem } from '../models/order.models';

const CART_KEY = 'cart';
const CART_PHARMACY_KEY = 'cart_pharmacy_id';

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly storage = inject(StorageService);

  private readonly _items = signal<CartItem[]>([]);
  private readonly _pharmacyId = signal<string | null>(null);

  readonly items = this._items.asReadonly();
  readonly pharmacyId = this._pharmacyId.asReadonly();

  readonly itemCount = computed(() =>
    this._items().reduce((sum, item) => sum + item.quantity, 0),
  );

  readonly subtotal = computed(() =>
    Math.round(
      this._items().reduce((sum, item) => sum + item.price * item.quantity, 0) * 100,
    ) / 100,
  );

  constructor() {
    this.loadCart();
  }

  // ─── Add / Update / Remove ─────────────────────────────────

  addItem(item: CartItem, pharmacyId: string): void {
    // If switching pharmacy, clear cart
    if (this._pharmacyId() && this._pharmacyId() !== pharmacyId) {
      this.clear();
    }
    this._pharmacyId.set(pharmacyId);

    const items = [...this._items()];
    const existing = items.findIndex((i) => i.productId === item.productId);

    if (existing >= 0) {
      items[existing] = { ...items[existing], quantity: items[existing].quantity + item.quantity };
    } else {
      items.push({ ...item });
    }

    this._items.set(items);
    this.saveCart();
  }

  updateQuantity(productId: string, quantity: number): void {
    if (quantity <= 0) {
      this.removeItem(productId);
      return;
    }

    const items = this._items().map((item) =>
      item.productId === productId ? { ...item, quantity } : item,
    );
    this._items.set(items);
    this.saveCart();
  }

  removeItem(productId: string): void {
    const items = this._items().filter((i) => i.productId !== productId);
    this._items.set(items);
    if (items.length === 0) {
      this._pharmacyId.set(null);
    }
    this.saveCart();
  }

  clear(): void {
    this._items.set([]);
    this._pharmacyId.set(null);
    this.storage.remove(CART_KEY);
    this.storage.remove(CART_PHARMACY_KEY);
  }

  // ─── Delivery Fee Calculation (client-side estimate) ───────

  estimateDeliveryFee(distanceMeters: number): number {
    const baseFee = 7.99;
    const baseRadius = 3000;
    if (distanceMeters <= baseRadius) return baseFee;
    const extraKm = (distanceMeters - baseRadius) / 1000;
    return Math.round((baseFee + extraKm * 1.0) * 100) / 100;
  }

  // ─── Persistence ───────────────────────────────────────────

  private async loadCart(): Promise<void> {
    const items = await this.storage.getJson<CartItem[]>(CART_KEY);
    const pharmacyId = await this.storage.get(CART_PHARMACY_KEY);
    if (items) this._items.set(items);
    if (pharmacyId) this._pharmacyId.set(pharmacyId);
  }

  private saveCart(): void {
    this.storage.setJson(CART_KEY, this._items());
    const pid = this._pharmacyId();
    if (pid) {
      this.storage.set(CART_PHARMACY_KEY, pid);
    }
  }
}

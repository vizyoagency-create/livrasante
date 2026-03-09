import { Component, OnInit, OnDestroy, inject, signal, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { WebSocketService } from '../../../core/services/websocket.service';
import {
  AdminSupportThreadDetail,
  SupportMessage,
  SupportThreadStatus,
  SupportCategory,
  SupportSeverity,
} from '../../../core/models/admin.models';

@Component({
  selector: 'dash-support-detail',
  standalone: true,
  imports: [RouterLink, FormsModule],
  template: `
    <div class="p-6 max-w-7xl mx-auto">
      <a routerLink="/admin/support" class="text-sm text-primary-600 hover:text-primary-700 mb-4 inline-block">&larr; Retour au support</a>

      @if (isLoading()) {
        <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-10 text-center text-gray-500">Chargement...</div>
      } @else if (thread()) {
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <!-- Left column: Chat history -->
          <div class="lg:col-span-2 space-y-6">
            <!-- Header -->
            <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <div class="flex items-center justify-between mb-3">
                <h2 class="text-lg font-semibold text-gray-900">Ticket <span class="font-mono text-gray-500">{{ thread()!.id.slice(0, 8) }}...</span></h2>
                <span class="inline-block px-3 py-1 text-sm font-medium rounded-full" [class]="getStatusClass(thread()!.status)">
                  {{ getStatusLabel(thread()!.status) }}
                </span>
              </div>
              <div class="flex flex-wrap gap-4 text-sm">
                <div>
                  <span class="text-xs text-gray-500 uppercase">Créé le</span>
                  <p class="text-gray-900">{{ formatDateTime(thread()!.createdAt) }}</p>
                </div>
                @if (thread()!.resolvedAt) {
                  <div>
                    <span class="text-xs text-gray-500 uppercase">Résolu le</span>
                    <p class="text-gray-900">{{ formatDateTime(thread()!.resolvedAt!) }}</p>
                  </div>
                }
              </div>
            </div>

            <!-- Messages -->
            <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 class="text-base font-semibold text-gray-900 mb-4">Historique de conversation</h3>
              <div #chatContainer class="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                @for (msg of thread()!.messages; track msg.id) {
                  <div class="p-3 rounded-lg" [class]="getMessageClass(msg.role)">
                    <div class="flex items-center gap-2 mb-1">
                      <span class="text-xs font-semibold" [class]="getMessageLabelClass(msg.role)">
                        {{ getMessageRoleLabel(msg.role) }}
                      </span>
                      <span class="text-xs text-gray-400">{{ formatDateTime(msg.createdAt) }}</span>
                    </div>
                    <p class="text-sm text-gray-900 whitespace-pre-wrap">{{ msg.content }}</p>
                  </div>
                }
                @if (thread()!.messages.length === 0) {
                  <p class="text-sm text-gray-400 text-center py-4">Aucun message</p>
                }
              </div>

              <!-- Admin message input -->
              @if (thread()!.status !== 'RESOLVED') {
                <div class="mt-4 flex gap-2 border-t border-gray-100 pt-4">
                  <input type="text" [(ngModel)]="newMessage" (keydown.enter)="sendMessage()"
                    placeholder="Envoyer un message au client..."
                    class="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    [disabled]="isSending()" />
                  <button (click)="sendMessage()" [disabled]="isSending() || !newMessage.trim()"
                    class="bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
                    {{ isSending() ? 'Envoi...' : 'Envoyer' }}
                  </button>
                </div>
              }
            </div>
          </div>

          <!-- Right column: Info + Report + Actions -->
          <div class="space-y-6">
            <!-- Client info -->
            <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 class="text-base font-semibold text-gray-900 mb-3">Client</h3>
              <p class="text-sm font-medium text-gray-900">{{ thread()!.user.displayName }}</p>
              @if (thread()!.user.email) {
                <p class="text-xs text-gray-500">{{ thread()!.user.email }}</p>
              }
              @if (thread()!.user.phone) {
                <p class="text-xs text-gray-500">{{ thread()!.user.phone }}</p>
              }
              <p class="text-xs text-gray-400 mt-1">Rôle : {{ thread()!.user.role }}</p>
            </div>

            <!-- Category / Severity badges -->
            <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
              <h3 class="text-base font-semibold text-gray-900 mb-3">Détails</h3>
              <div class="space-y-3">
                <div>
                  <p class="text-xs text-gray-500 uppercase mb-1">Catégorie</p>
                  <span class="inline-block px-2.5 py-1 text-xs font-medium rounded-full" [class]="getCategoryClass(thread()!.category)">
                    {{ getCategoryLabel(thread()!.category) }}
                  </span>
                </div>
                <div>
                  <p class="text-xs text-gray-500 uppercase mb-1">Gravité</p>
                  @if (thread()!.severity) {
                    <span class="inline-block px-2.5 py-1 text-xs font-medium rounded-full" [class]="getSeverityClass(thread()!.severity!)">
                      {{ getSeverityLabel(thread()!.severity!) }}
                    </span>
                  } @else {
                    <span class="text-sm text-gray-400">Non évaluée</span>
                  }
                </div>
                <div>
                  <p class="text-xs text-gray-500 uppercase mb-1">Statut</p>
                  <span class="inline-block px-2.5 py-1 text-xs font-medium rounded-full" [class]="getStatusClass(thread()!.status)">
                    {{ getStatusLabel(thread()!.status) }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Linked order -->
            @if (thread()!.order) {
              <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h3 class="text-base font-semibold text-gray-900 mb-3">Commande liée</h3>
                <p class="text-sm text-gray-900 font-mono">{{ thread()!.order!.id.slice(0, 8) }}...</p>
                <p class="text-xs text-gray-500">{{ thread()!.order!.pharmacy.name }}</p>
                <p class="text-xs text-gray-500">{{ formatCurrency(thread()!.order!.totalAmount) }} — {{ thread()!.order!.status }}</p>
                <a [routerLink]="'/admin/orders/' + thread()!.order!.id" class="text-xs text-primary-600 hover:text-primary-700 mt-1 inline-block">Voir la commande</a>
              </div>
            }

            <!-- AI Report -->
            @if (thread()!.report) {
              <div class="bg-violet-50 rounded-xl border border-violet-200 p-6">
                <h3 class="text-base font-semibold text-violet-900 mb-3">🤖 Rapport IA</h3>
                <div class="space-y-3">
                  <div>
                    <p class="text-xs text-violet-500 uppercase mb-1">Résumé</p>
                    <p class="text-sm text-violet-900">{{ thread()!.report!.summary }}</p>
                  </div>
                  <div>
                    <p class="text-xs text-violet-500 uppercase mb-1">Gravité évaluée</p>
                    <span class="inline-block px-2 py-0.5 text-xs font-medium rounded-full" [class]="getSeverityClass(thread()!.report!.severity)">
                      {{ getSeverityLabel(thread()!.report!.severity) }}
                    </span>
                  </div>
                  <div>
                    <p class="text-xs text-violet-500 uppercase mb-1">Description du problème</p>
                    <p class="text-sm text-violet-800">{{ thread()!.report!.problemDescription }}</p>
                  </div>
                  <div>
                    <p class="text-xs text-violet-500 uppercase mb-1">Résolution</p>
                    <p class="text-sm text-violet-800">{{ thread()!.report!.resolution }}</p>
                  </div>
                  @if (thread()!.report!.requiresHumanAction) {
                    <div class="bg-orange-100 border border-orange-200 rounded-lg p-3">
                      <p class="text-xs font-semibold text-orange-700">⚠️ Action humaine requise</p>
                    </div>
                  }
                  @if (thread()!.report!.recommendedActions.length > 0) {
                    <div>
                      <p class="text-xs text-violet-500 uppercase mb-1">Actions recommandées</p>
                      <ul class="space-y-1">
                        @for (action of thread()!.report!.recommendedActions; track action) {
                          <li class="text-sm text-violet-800 flex items-start gap-1.5">
                            <span class="text-violet-400 mt-0.5">•</span>
                            <span>{{ action }}</span>
                          </li>
                        }
                      </ul>
                    </div>
                  }
                </div>
              </div>
            }

            <!-- Actions -->
            @if (thread()!.status !== 'RESOLVED') {
              <div class="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                <h3 class="text-base font-semibold text-gray-900 mb-3">Actions</h3>
                <div class="space-y-2">
                  @if (thread()!.status !== 'ESCALATED') {
                    <button (click)="escalate()"
                      class="w-full text-sm bg-orange-50 text-orange-700 hover:bg-orange-100 px-4 py-2 rounded-lg font-medium transition-colors">
                      Escalader
                    </button>
                  }
                  <button (click)="resolve()"
                    class="w-full text-sm bg-green-50 text-green-700 hover:bg-green-100 px-4 py-2 rounded-lg font-medium transition-colors">
                    Marquer résolu
                  </button>
                </div>
              </div>
            }
          </div>
        </div>

        @if (toast()) {
          <div class="fixed bottom-6 right-6 px-4 py-3 rounded-lg shadow-lg text-sm font-medium z-50"
            [class]="toast()!.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'">
            {{ toast()!.message }}
          </div>
        }
      }
    </div>
  `,
})
export class SupportDetailPage implements OnInit, OnDestroy, AfterViewChecked {
  private readonly route = inject(ActivatedRoute);
  private readonly adminService = inject(AdminService);
  private readonly wsService = inject(WebSocketService);

  @ViewChild('chatContainer') chatContainer!: ElementRef<HTMLDivElement>;

  readonly thread = signal<AdminSupportThreadDetail | null>(null);
  readonly isLoading = signal(true);
  readonly isSending = signal(false);
  readonly toast = signal<{ type: string; message: string } | null>(null);
  newMessage = '';
  private shouldScrollToBottom = false;
  private threadId: string | null = null;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.threadId = id;
      this.loadThread(id);
      this.setupWebSocket(id);
    }
  }

  ngAfterViewChecked(): void {
    if (this.shouldScrollToBottom && this.chatContainer) {
      const el = this.chatContainer.nativeElement;
      el.scrollTop = el.scrollHeight;
      this.shouldScrollToBottom = false;
    }
  }

  ngOnDestroy(): void {
    if (this.threadId) {
      this.wsService.leaveSupportThread(this.threadId);
    }
    this.wsService.off('support:new-message');
    this.wsService.off('support:thread-updated');
  }

  sendMessage(): void {
    const content = this.newMessage.trim();
    if (!content || !this.threadId || this.isSending()) return;

    this.isSending.set(true);
    this.adminService.sendSupportMessage(this.threadId, content).subscribe({
      next: () => {
        this.newMessage = '';
        this.isSending.set(false);
      },
      error: () => {
        this.isSending.set(false);
        this.showToast('error', "Erreur lors de l'envoi du message");
      },
    });
  }

  escalate(): void {
    const id = this.thread()?.id;
    if (!id) return;
    this.adminService.escalateSupportThread(id).subscribe({
      next: () => {
        this.showToast('success', 'Ticket escaladé');
        this.loadThread(id);
      },
      error: () => this.showToast('error', "Erreur lors de l'escalade"),
    });
  }

  resolve(): void {
    const id = this.thread()?.id;
    if (!id) return;
    this.adminService.resolveSupportThread(id).subscribe({
      next: () => {
        this.showToast('success', 'Ticket résolu');
        this.loadThread(id);
      },
      error: () => this.showToast('error', 'Erreur lors de la résolution'),
    });
  }

  getStatusLabel(status: SupportThreadStatus): string {
    const labels: Record<SupportThreadStatus, string> = {
      OPEN: 'Ouvert',
      RESOLVED: 'Résolu',
      ESCALATED: 'Escaladé',
    };
    return labels[status] ?? status;
  }

  getStatusClass(status: SupportThreadStatus): string {
    const classes: Record<SupportThreadStatus, string> = {
      OPEN: 'bg-blue-100 text-blue-700',
      RESOLVED: 'bg-green-100 text-green-700',
      ESCALATED: 'bg-red-100 text-red-700',
    };
    return classes[status] ?? 'bg-gray-100 text-gray-700';
  }

  getCategoryLabel(category: SupportCategory): string {
    const labels: Record<SupportCategory, string> = {
      ORDER: 'Commande',
      DELIVERY: 'Livraison',
      PAYMENT: 'Paiement',
      ACCOUNT: 'Compte',
      OTHER: 'Autre',
    };
    return labels[category] ?? category;
  }

  getCategoryClass(category: SupportCategory): string {
    const classes: Record<SupportCategory, string> = {
      ORDER: 'bg-emerald-100 text-emerald-700',
      DELIVERY: 'bg-blue-100 text-blue-700',
      PAYMENT: 'bg-amber-100 text-amber-700',
      ACCOUNT: 'bg-purple-100 text-purple-700',
      OTHER: 'bg-gray-100 text-gray-700',
    };
    return classes[category] ?? 'bg-gray-100 text-gray-700';
  }

  getSeverityLabel(severity: SupportSeverity): string {
    const labels: Record<SupportSeverity, string> = {
      LOW: 'Basse',
      MEDIUM: 'Moyenne',
      HIGH: 'Haute',
      CRITICAL: 'Critique',
    };
    return labels[severity] ?? severity;
  }

  getSeverityClass(severity: SupportSeverity): string {
    const classes: Record<SupportSeverity, string> = {
      LOW: 'bg-green-100 text-green-700',
      MEDIUM: 'bg-amber-100 text-amber-700',
      HIGH: 'bg-orange-100 text-orange-700',
      CRITICAL: 'bg-red-100 text-red-700',
    };
    return classes[severity] ?? 'bg-gray-100 text-gray-700';
  }

  getMessageRoleLabel(role: string): string {
    const labels: Record<string, string> = {
      user: '👤 Client',
      assistant: '🤖 Assistant IA',
      admin: '🛡️ Conseiller',
      system: '⚙️ Système',
    };
    return labels[role] ?? role;
  }

  getMessageClass(role: string): string {
    const classes: Record<string, string> = {
      user: 'bg-gray-50 border border-gray-100',
      assistant: 'bg-violet-50 border border-violet-100',
      admin: 'bg-emerald-50 border border-emerald-100',
      system: 'bg-blue-50 border border-blue-100',
    };
    return classes[role] ?? 'bg-gray-50';
  }

  getMessageLabelClass(role: string): string {
    const classes: Record<string, string> = {
      user: 'text-gray-700',
      assistant: 'text-violet-700',
      admin: 'text-emerald-700',
      system: 'text-blue-700',
    };
    return classes[role] ?? 'text-gray-700';
  }

  formatDateTime(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
    }).format(amount);
  }

  private setupWebSocket(threadId: string): void {
    this.wsService.connect();
    this.wsService.joinSupportThread(threadId);

    this.wsService.on<{ threadId: string; message: SupportMessage }>(
      'support:new-message',
      (data) => {
        if (data.threadId !== threadId) return;
        const current = this.thread();
        if (!current) return;
        // Dedup by message id
        if (current.messages.some((m) => m.id === data.message.id)) return;
        this.thread.set({
          ...current,
          messages: [...current.messages, data.message],
        });
        this.shouldScrollToBottom = true;
      },
    );

    this.wsService.on<{ threadId: string; status?: string }>(
      'support:thread-updated',
      (data) => {
        if (data.threadId !== threadId) return;
        const current = this.thread();
        if (!current) return;
        if (data.status) {
          this.thread.set({
            ...current,
            status: data.status as SupportThreadStatus,
          });
        }
      },
    );
  }

  private loadThread(id: string): void {
    this.adminService.getSupportThread(id).subscribe({
      next: (data) => {
        this.thread.set(data);
        this.isLoading.set(false);
        this.shouldScrollToBottom = true;
      },
      error: () => this.isLoading.set(false),
    });
  }

  private showToast(type: string, message: string): void {
    this.toast.set({ type, message });
    setTimeout(() => this.toast.set(null), 3000);
  }
}

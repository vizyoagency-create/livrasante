// ─── Dashboard ────────────────────────────────────────

export interface AdminDashboard {
  pharmacies: { active: number; pending: number; blocked: number; total: number };
  drivers: { active: number; pending: number; blocked: number; total: number };
  clients: { total: number; newToday: number };
  orders: {
    today: { total: number; delivered: number; cancelled: number; inProgress: number };
  };
  revenue: { today: number; week: number; month: number };
  kpis: {
    platformCommissions: number;
    avgDeliveryMinutes: number;
    pharmacyAcceptanceRate: number;
    deliveryCompletionRate: number;
    avgDriverRating: number;
  };
  charts: {
    ordersPerDay: Array<{ date: string; count: number }>;
    ordersByStatus: Array<{ status: string; count: number }>;
    topPharmacies: Array<{ id: string; name: string; count: number }>;
  };
}

// ─── Pharmacy ─────────────────────────────────────────

export interface AdminPharmacy {
  id: string;
  name: string;
  siret: string;
  address: string;
  city: string;
  postalCode: string;
  phone: string | null;
  isValidated: boolean;
  isOnline: boolean;
  licenceUrl: string | null;
  openingHours: unknown;
  createdAt: string;
  user: { id: string; email: string; isActive: boolean; createdAt?: string };
  _count?: { orders: number; products?: number };
  coverImageUrl: string | null;
  // Detail fields
  licenceSignedUrl?: string | null;
  coverImageSignedUrl?: string | null;
  recentOrders?: Array<{
    id: string;
    status: string;
    totalAmount: number;
    deliveryFee: number;
    createdAt: string;
    client: { firstName: string; lastName: string };
  }>;
  stats?: {
    totalOrders: number;
    totalRevenue: number;
    acceptanceRate: number;
  };
}

// ─── Driver ───────────────────────────────────────────

export interface AdminDriver {
  id: string;
  firstName: string;
  lastName: string;
  vehicleType: string;
  isValidated: boolean;
  isAvailable: boolean;
  idDocUrl: string | null;
  kbisUrl: string | null;
  ribIban: string | null;
  vehiclePhoto: string | null;
  createdAt: string;
  user: { id: string; email: string; phone?: string | null; isActive: boolean; createdAt?: string };
  _count?: { orders: number };
  averageRating?: number | null;
  reviewCount?: number;
  // Detail fields
  idDocSignedUrl?: string | null;
  kbisSignedUrl?: string | null;
  vehiclePhotoSignedUrl?: string | null;
  recentOrders?: Array<{
    id: string;
    status: string;
    totalAmount: number;
    deliveryFee: number;
    createdAt: string;
    pharmacy: { name: string };
  }>;
  totalEarnings?: number;
  reviews?: Array<{
    id: string;
    rating: number;
    comment: string | null;
    createdAt: string;
    client: { firstName: string; lastName: string };
  }>;
}

// ─── Client ───────────────────────────────────────────

export interface AdminClient {
  id: string;
  firstName: string;
  lastName: string;
  carteVitaleUrl: string | null;
  mutuelleUrl: string | null;
  createdAt: string;
  user: { id: string; email: string; phone: string | null; isActive: boolean; createdAt?: string };
  addresses?: Array<{ id: string; label: string; street: string; city: string; postalCode: string }>;
  _count?: { orders: number };
  recentOrders?: Array<{
    id: string;
    status: string;
    totalAmount: number;
    deliveryFee: number;
    createdAt: string;
    pharmacy: { name: string };
  }>;
}

// ─── Payment ──────────────────────────────────────────

export interface AdminPayment {
  id: string;
  orderId: string;
  stripePaymentId: string;
  amount: number;
  platformFee: number;
  driverPayout: number;
  pharmacyPayout: number;
  status: string;
  createdAt: string;
  order?: {
    id: string;
    client?: { firstName: string; lastName: string };
    pharmacy?: { name: string };
  };
}

export interface PaymentsSummary {
  totalAmount: number;
  totalPlatformFee: number;
  totalDriverPayout: number;
  totalPharmacyPayout: number;
  count: number;
}

// ─── Settings ─────────────────────────────────────────

export interface AdminSettings {
  deliveryFeeBase: number;
  deliveryFeePerKm: number;
  deliveryBaseRadius: number;
  nightFee: number;
  nightStartHour: number;
  nightEndHour: number;
  parapharmacyCommission: number;
  platformCommission: number;
  driverSearchRadius: number;
  driverTimeout: number;
  driverMaxRetries: number;
  serviceZones: Array<{ city: string; radius: number }>;
  supportPhoneNumber: string;
  supportAiEnabled: boolean;
  supportMaxAiMessages: number;
  supportAiSuggestionsEnabled: boolean;
  supportVoiceAiEnabled: boolean;
  supportAutoReportEnabled: boolean;
}

// ─── Audit Log ────────────────────────────────────────

export interface AuditLogEntry {
  id: string;
  adminId: string;
  action: string;
  target: string;
  details: Record<string, unknown> | null;
  createdAt: string;
}

// ─── Support ─────────────────────────────────────────

export type SupportThreadStatus = 'OPEN' | 'RESOLVED' | 'ESCALATED';
export type SupportCategory = 'ORDER' | 'DELIVERY' | 'PAYMENT' | 'ACCOUNT' | 'OTHER';
export type SupportSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface AdminSupportThread {
  id: string;
  userId: string;
  orderId: string | null;
  category: SupportCategory;
  status: SupportThreadStatus;
  severity: SupportSeverity | null;
  summary: string | null;
  report: SupportReport | null;
  clientChatEnabled: boolean;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  user: { id: string; displayName: string; email: string | null; phone: string | null };
  _count?: { messages: number };
}

export interface AdminSupportThreadDetail extends AdminSupportThread {
  messages: SupportMessage[];
  order?: { id: string; status: string; totalAmount: number; createdAt: string; pharmacy: { name: string } } | null;
  user: { id: string; displayName: string; email: string | null; phone: string | null; role: string };
}

export interface SupportMessage {
  id: string;
  threadId: string;
  role: 'user' | 'assistant' | 'system' | 'admin';
  content: string;
  audioUrl?: string;
  duration?: number;
  transcription?: string;
  createdAt: string;
}

export interface SupportReport {
  summary: string;
  severity: SupportSeverity;
  problemDescription: string;
  resolution: string;
  requiresHumanAction: boolean;
  recommendedActions: string[];
}

// ─── Generic ──────────────────────────────────────────

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

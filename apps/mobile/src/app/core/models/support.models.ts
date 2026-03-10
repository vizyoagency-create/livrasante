export type SupportCategory =
  | 'ORDER'
  | 'DELIVERY'
  | 'PAYMENT'
  | 'ACCOUNT'
  | 'OTHER';

export type SupportThreadStatus = 'OPEN' | 'RESOLVED' | 'ESCALATED';

export type SupportSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface SupportThread {
  id: string;
  category: SupportCategory;
  status: SupportThreadStatus;
  severity: SupportSeverity | null;
  summary: string | null;
  orderId: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  clientChatEnabled?: boolean;
  _count?: { messages: number };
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

export interface SupportThreadDetail extends SupportThread {
  messages: SupportMessage[];
}

export interface SupportSettings {
  supportPhoneNumber: string;
  aiEnabled: boolean;
  voiceAiEnabled: boolean;
}

export interface StreamResult {
  autoClosed?: boolean;
  threadClosed?: boolean;
  adminActive?: boolean;
  escalationNeeded?: boolean;
  transcription?: string;
  report?: unknown;
}

export interface FaqCategory {
  id: SupportCategory;
  label: string;
  icon: string;
  color: string;
  questions: FaqItem[];
}

export interface FaqItem {
  question: string;
  answer: string;
}

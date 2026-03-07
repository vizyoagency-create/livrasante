// ─── User & Auth Models ─────────────────────────────────────────

export enum UserRole {
  CLIENT = 'CLIENT',
  PHARMACY = 'PHARMACY',
  DRIVER = 'DRIVER',
  ADMIN = 'ADMIN',
}

export interface VizgoAuthUser {
  id: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Merged user data returned by GET /auth/me */
export interface MeResponse extends VizgoAuthUser {
  role: UserRole;
  status: 'ACTIVE' | 'SUSPENDED';
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  localId: string;
  /** Populated for DRIVER role only — true when KYC documents are validated */
  isDriverValidated?: boolean;
  /** Populated for DRIVER role only — true when KYC documents have been submitted */
  hasSubmittedKyc?: boolean;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  displayName: string;
  role: UserRole;
  firstName?: string;
  lastName?: string;
  phone?: string;
}

// ─── Phone OTP Auth ─────────────────────────────────────────────

export interface SendOtpResponse {
  message: string;
  devCode?: string;
}

export interface VerifyOtpResponse extends AuthTokens {
  isNewUser: boolean;
}

export interface CompleteProfileData {
  firstName: string;
  lastName: string;
  email?: string;
}

// ─── Error Codes (from VizgoAuthExceptionFilter) ────────────────

export enum VizgoAuthErrorCode {
  TOKEN_EXPIRED = 'TOKEN_EXPIRED',
  TOKEN_INVALID = 'TOKEN_INVALID',
  HMAC_ERROR = 'HMAC_ERROR',
  INVALID_CREDENTIALS = 'INVALID_CREDENTIALS',
  USER_NOT_FOUND = 'USER_NOT_FOUND',
  EMAIL_ALREADY_EXISTS = 'EMAIL_ALREADY_EXISTS',
  VIZYO_AUTH_UNAVAILABLE = 'VIZYO_AUTH_UNAVAILABLE',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

export interface ApiError {
  statusCode: number;
  error: string;
  code: VizgoAuthErrorCode;
  message: string;
  timestamp: string;
}

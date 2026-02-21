/**
 * Vizyo Auth Module Types
 * Types and interfaces for Vizyo Auth API integration
 */

// ============================================================================
// Configuration
// ============================================================================

export interface VizgoAuthConfig {
  url: string;
  appId: string;
  appSecret: string;
  hmacEnabled: boolean;
}

// ============================================================================
// User
// ============================================================================

export interface VizgoAuthUser {
  id: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// Tokens
// ============================================================================

export interface VizgoAuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

// ============================================================================
// Error
// ============================================================================

export interface VizgoAuthError {
  code: string;
  message: string;
  statusCode: number;
}

// ============================================================================
// DTOs (internal, for Vizyo Auth API calls)
// ============================================================================

export interface VizgoAuthRegisterDto {
  email: string;
  password: string;
  displayName: string;
}

export interface VizgoAuthLoginDto {
  email: string;
  password: string;
}

// ============================================================================
// API Responses
// ============================================================================

export interface VizgoAuthRegisterResponse {
  user: VizgoAuthUser;
  tokens: VizgoAuthTokens;
}

// ============================================================================
// User Management (Admin)
// ============================================================================

export interface VizgoAuthAppUser {
  id: string;
  email: string;
  displayName: string | null;
  createdAt: string;
  lastLoginAt: string | null;
  status: 'active' | 'suspended';
  role: string;
}

export interface VizgoAuthUsersPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface VizgoAuthUsersResponse {
  users: VizgoAuthAppUser[];
  pagination: VizgoAuthUsersPagination;
}

export interface VizgoAuthUserDetail extends VizgoAuthAppUser {
  emailVerified: boolean;
  updatedAt: string;
  userApp: {
    role: string;
    status: 'active' | 'suspended';
    createdAt: string;
  };
  sessions: Array<{
    id: string;
    createdAt: string;
    expiresAt: string;
  }>;
}

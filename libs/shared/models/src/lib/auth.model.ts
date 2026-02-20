import { UserRole } from './user.model';

export interface RegisterDto {
  email: string;
  phone: string;
  password: string;
  role: UserRole;
  firstName?: string;
  lastName?: string;
  // Pharmacy-specific
  pharmacyName?: string;
  siret?: string;
  pharmacyAddress?: string;
  city?: string;
  postalCode?: string;
  lat?: number;
  lng?: number;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface LoginResponseDto {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    role: UserRole;
    isVerified: boolean;
  };
}

export interface RefreshTokenDto {
  refreshToken: string;
}

export interface SendOtpDto {
  phone: string;
}

export interface VerifyOtpDto {
  phone: string;
  code: string;
}

export interface ForgotPasswordDto {
  email: string;
}

export interface ResetPasswordDto {
  token: string;
  newPassword: string;
}

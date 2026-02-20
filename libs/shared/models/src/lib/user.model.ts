export enum UserRole {
  CLIENT = 'CLIENT',
  PHARMACY = 'PHARMACY',
  DRIVER = 'DRIVER',
  ADMIN = 'ADMIN',
}

export interface User {
  id: string;
  email: string;
  phone: string | null;
  passwordHash: string;
  role: UserRole;
  isVerified: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface JwtPayload {
  sub: string;
  role: UserRole;
  email: string;
}

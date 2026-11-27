import { Role } from './roles';

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: Role;
}
export type SafeUser = Omit<User, 'passwordHash'>;

export interface RefreshSession {
  id: string;
  userId: number;
  refreshTokenHash: string | null;
  expiresAt: number;
  revoked: boolean;
}

export interface AccessClaims {
  sub: number;
  sid: string;
  type: 'access';
  role: Role;
}
export interface RefreshClaims {
  sub: number;
  sid: string;
  type: 'refresh';
  jti: string;
}

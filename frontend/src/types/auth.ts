import { User } from './index';

/**
 * Data required for user registration
 */
export interface RegisterData {
  name: string;
  email: string;
  password: string;
}

/**
 * Data required for user login
 */
export interface LoginData {
  email: string;
  password: string;
}

/**
 * Response from successful authentication
 */
export interface AuthResponse {
  token: string;
  user: User;
}

/**
 * JWT payload structure
 */
export interface JWTPayload {
  userId: string;
  email: string;
  role: 'user' | 'admin';
  iat: number;
  exp: number;
}

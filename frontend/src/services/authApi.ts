import { api } from './api';

/**
 * Request payload for user login
 */
export interface LoginRequest {
  email: string;
  password: string;
}

/**
 * Request payload for user registration
 */
export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
}

/**
 * Response payload from successful authentication (login/register)
 */
export interface AuthResponse {
  token: string;
  user: {
    id: string;
    email: string;
    name: string;
    role: 'user' | 'admin';
  };
}

/**
 * Authentication API service
 * Provides type-safe methods for auth-related API calls
 */
export const authApi = {
  /**
   * Login with email and password
   * @param data - Login credentials
   * @returns Promise with auth response containing token and user details
   */
  login: (data: LoginRequest) => 
    api.post<{ data: AuthResponse }>('/auth/login', data),
  
  /**
   * Register a new user account
   * @param data - Registration details (email, password, name)
   * @returns Promise with auth response containing token and user details
   */
  register: (data: RegisterRequest) => 
    api.post<{ data: AuthResponse }>('/auth/register', data),
  
  /**
   * Register a new admin account (requires admin privileges or bootstrap scenario)
   * @param data - Registration details (email, password, name)
   * @returns Promise with auth response containing token and user details
   */
  registerAdmin: (data: RegisterRequest) =>
    api.post<{ data: AuthResponse }>('/auth/register-admin', data),
};

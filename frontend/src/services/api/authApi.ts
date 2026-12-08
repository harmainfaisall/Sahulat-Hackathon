import { apiRequest } from './apiClient';
import type { User, UserRole } from '@/types';

/**
 * Documented API Contract — Authentication (`/auth`)
 * Backend routes expected:
 * - POST /auth/login
 * - POST /auth/register
 * - POST /auth/logout
 * - GET  /auth/me
 * - POST /auth/forgot-password
 * - POST /auth/reset-password
 */
export interface LoginRequest {
  identifier: string; // email or Pakistani phone number
  password: string;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  role: Extract<UserRole, 'customer' | 'provider'>;
  city: string;
  area?: string;
  primaryCategory?: string;
  experienceYears?: number;
  cnic?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  password: string;
}

export const authApi = {
  login(payload: LoginRequest): Promise<AuthResponse> {
    return apiRequest<AuthResponse>({
      method: 'POST',
      url: '/auth/login',
      data: payload,
    });
  },

  register(payload: RegisterRequest): Promise<AuthResponse> {
    return apiRequest<AuthResponse>({
      method: 'POST',
      url: '/auth/register',
      data: payload,
    });
  },

  getCurrentUser(): Promise<{ user: User }> {
    return apiRequest<{ user: User }>({
      method: 'GET',
      url: '/auth/me',
    });
  },

  logout(): Promise<{ message: string }> {
    return apiRequest<{ message: string }>({
      method: 'POST',
      url: '/auth/logout',
    });
  },

  forgotPassword(payload: ForgotPasswordRequest): Promise<{ message: string }> {
    return apiRequest<{ message: string }>({
      method: 'POST',
      url: '/auth/forgot-password',
      data: payload,
    });
  },

  resetPassword(payload: ResetPasswordRequest): Promise<{ message: string }> {
    return apiRequest<{ message: string }>({
      method: 'POST',
      url: '/auth/reset-password',
      data: payload,
    });
  },
};

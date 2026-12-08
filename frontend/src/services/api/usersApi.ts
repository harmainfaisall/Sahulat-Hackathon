import { apiRequest } from './apiClient';
import type { User } from '@/types';

/**
 * Documented API Contract — Users (`/users`)
 * - GET   /users/profile
 * - PATCH /users/profile
 * - PATCH /users/password
 */
export interface UpdateProfilePayload {
  fullName?: string;
  phone?: string;
  city?: string;
  area?: string;
  avatarUrl?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export const usersApi = {
  getProfile(): Promise<{ user: User }> {
    return apiRequest<{ user: User }>({
      method: 'GET',
      url: '/users/profile',
    });
  },

  updateProfile(payload: UpdateProfilePayload): Promise<{ user: User }> {
    return apiRequest<{ user: User }>({
      method: 'PATCH',
      url: '/users/profile',
      data: payload,
    });
  },

  changePassword(payload: ChangePasswordPayload): Promise<{ message: string }> {
    return apiRequest<{ message: string }>({
      method: 'PATCH',
      url: '/users/password',
      data: payload,
    });
  },
};

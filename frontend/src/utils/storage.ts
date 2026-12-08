import type { User } from '@/types';

const TOKEN_KEY = 'sahulat_access_token';
const USER_KEY = 'sahulat_session_user';
const SESSION_MODE_KEY = 'sahulat_session_mode';

export type SessionMode = 'api' | 'demo_preview';

/**
 * Stores only the session JWT token and non-sensitive user profile metadata.
 * Passwords or secrets are NEVER stored in browser storage.
 */
export const authStorage = {
  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  },

  setToken(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
  },

  getUser(): User | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  },

  setUser(user: User): void {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  getSessionMode(): SessionMode {
    const raw = localStorage.getItem(SESSION_MODE_KEY);
    return raw === 'demo_preview' ? 'demo_preview' : 'api';
  },

  setSessionMode(mode: SessionMode): void {
    localStorage.setItem(SESSION_MODE_KEY, mode);
  },

  clear(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(SESSION_MODE_KEY);
  },
};

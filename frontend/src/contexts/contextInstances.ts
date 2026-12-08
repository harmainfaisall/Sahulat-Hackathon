import { createContext } from 'react';
import type { LoginRequest, RegisterRequest } from '@/services/api/authApi';
import type { SocketConnectionStatus } from '@/sockets/socketClient';
import type { NotificationItemData, User, UserRole } from '@/types';
import type { SessionMode } from '@/utils/storage';

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

export interface ToastContextValue {
  showToast: (toast: Omit<ToastMessage, 'id'>) => void;
}

export interface AuthContextValue {
  user: User | null;
  token: string | null;
  sessionMode: SessionMode;
  isAuthenticated: boolean;
  isInitializing: boolean;
  login: (payload: LoginRequest) => Promise<User>;
  register: (payload: RegisterRequest) => Promise<User>;
  enterDemoPreview: (role: UserRole) => User;
  logout: () => Promise<void>;
  updateSessionUser: (partial: Partial<User>) => void;
}

export interface NotificationContextValue {
  notifications: NotificationItemData[];
  unreadCount: number;
  socketStatus: SocketConnectionStatus;
  isLoading: boolean;
  error: string | null;
  refreshNotifications: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
}

export const ToastContext = createContext<ToastContextValue | undefined>(undefined);
export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
export const NotificationContext = createContext<NotificationContextValue | undefined>(undefined);

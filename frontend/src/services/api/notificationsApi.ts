import { apiRequest } from './apiClient';
import type { NotificationItemData } from '@/types';

/**
 * Documented API Contract — Notifications (`/notifications`)
 * - GET   /notifications
 * - PATCH /notifications/:id/read
 * - PATCH /notifications/read-all
 */
export const notificationsApi = {
  getNotifications(): Promise<{ notifications: NotificationItemData[]; unreadCount: number }> {
    return apiRequest<{ notifications: NotificationItemData[]; unreadCount: number }>({
      method: 'GET',
      url: '/notifications',
    });
  },

  markAsRead(notificationId: string): Promise<{ notification: NotificationItemData }> {
    return apiRequest<{ notification: NotificationItemData }>({
      method: 'PATCH',
      url: `/notifications/${notificationId}/read`,
    });
  },

  markAllAsRead(): Promise<{ message: string }> {
    return apiRequest<{ message: string }>({
      method: 'PATCH',
      url: '/notifications/read-all',
    });
  },
};

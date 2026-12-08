import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { NotificationContext, type NotificationContextValue } from '@/contexts/contextInstances';
import { DEMO_NOTIFICATIONS } from '@/data/demoData';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { notificationsApi } from '@/services/api/notificationsApi';
import { socketService, type SocketConnectionStatus } from '@/sockets/socketClient';
import type { NotificationItemData } from '@/types';

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user, token, sessionMode, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [notifications, setNotifications] = useState<NotificationItemData[]>([]);
  const [socketStatus, setSocketStatus] = useState<SocketConnectionStatus>('disconnected');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const refreshNotifications = useCallback(async () => {
    if (!isAuthenticated || !user) {
      setNotifications([]);
      return;
    }

    if (sessionMode === 'demo_preview') {
      setNotifications(
        DEMO_NOTIFICATIONS.map((item) => ({
          ...item,
          userId: user.id,
        }))
      );
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const res = await notificationsApi.getNotifications();
      setNotifications(res.notifications);
    } catch (err) {
      const message =
        typeof err === 'object' && err !== null && 'message' in err
          ? String((err as { message: string }).message)
          : 'Unable to load notifications.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, sessionMode, user]);

  useEffect(() => {
    let active = true;
    if (!isAuthenticated || !user) {
      return () => {
        active = false;
      };
    }

    if (sessionMode === 'demo_preview') {
      Promise.resolve().then(() => {
        if (!active) return;
        setNotifications(
          DEMO_NOTIFICATIONS.map((item) => ({
            ...item,
            userId: user.id,
          }))
        );
        setError(null);
      });
      return () => {
        active = false;
      };
    }

    notificationsApi
      .getNotifications()
      .then((res) => {
        if (!active) return;
        setNotifications(res.notifications);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const message =
          typeof err === 'object' && err !== null && 'message' in err
            ? String((err as { message: string }).message)
            : 'Unable to load notifications.';
        setError(message);
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated, sessionMode, user]);

  useEffect(() => {
    if (!isAuthenticated || !token || sessionMode !== 'api') {
      socketService.disconnect();
      return;
    }

    socketService.connect(token);

    const unsubStatus = socketService.onStatusChange((status) => {
      setSocketStatus(status);
    });

    const unsubNotification = socketService.onNotification(({ notification }) => {
      setNotifications((prev) => {
        if (prev.some((n) => n.id === notification.id)) return prev;
        return [notification, ...prev];
      });
      showToast({
        title: notification.title,
        description: notification.message,
        variant: 'info',
      });
    });

    const unsubBooking = socketService.onBookingEvent((event) => {
      showToast({
        title: `Booking ${event.referenceCode}: ${event.status}`,
        description: event.message,
        variant: event.status === 'Rejected' ? 'error' : 'success',
      });
      void refreshNotifications();
    });

    return () => {
      unsubStatus();
      unsubNotification();
      unsubBooking();
      socketService.disconnect();
    };
  }, [isAuthenticated, token, sessionMode, showToast, refreshNotifications]);

  const markAsRead = useCallback(
    async (id: string) => {
      if (sessionMode === 'demo_preview') {
        setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
        return;
      }
      await notificationsApi.markAsRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    },
    [sessionMode]
  );

  const markAllAsRead = useCallback(async () => {
    if (sessionMode === 'demo_preview') {
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      return;
    }
    await notificationsApi.markAllAsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }, [sessionMode]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const value = useMemo<NotificationContextValue>(
    () => ({
      notifications,
      unreadCount,
      socketStatus,
      isLoading,
      error,
      refreshNotifications,
      markAsRead,
      markAllAsRead,
    }),
    [notifications, unreadCount, socketStatus, isLoading, error, refreshNotifications, markAsRead, markAllAsRead]
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

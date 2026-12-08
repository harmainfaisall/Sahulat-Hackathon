import { io, type Socket } from 'socket.io-client';
import type { BookingStatus, NotificationItemData } from '@/types';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export type SocketConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface SocketBookingEvent {
  eventId: string;
  bookingId: string;
  referenceCode: string;
  status: BookingStatus;
  message: string;
  timestamp: string;
}

export interface SocketNotificationEvent {
  eventId: string;
  notification: NotificationItemData;
}

type StatusListener = (status: SocketConnectionStatus, reason?: string) => void;
type BookingListener = (event: SocketBookingEvent) => void;
type NotificationListener = (event: SocketNotificationEvent) => void;

class SahulatSocketService {
  private socket: Socket | null = null;
  private status: SocketConnectionStatus = 'disconnected';
  private processedEventIds = new Set<string>();
  private statusListeners = new Set<StatusListener>();
  private bookingListeners = new Set<BookingListener>();
  private notificationListeners = new Set<NotificationListener>();

  private setStatus(next: SocketConnectionStatus, reason?: string): void {
    this.status = next;
    this.statusListeners.forEach((cb) => cb(next, reason));
  }

  private rememberEvent(eventId: string): boolean {
    if (!eventId) return true;
    if (this.processedEventIds.has(eventId)) return false;
    this.processedEventIds.add(eventId);
    if (this.processedEventIds.size > 300) {
      const oldest = this.processedEventIds.values().next().value;
      if (oldest) this.processedEventIds.delete(oldest);
    }
    return true;
  }

  connect(token: string): void {
    if (this.socket?.connected) return;
    if (this.socket) {
      this.socket.disconnect();
    }

    this.setStatus('connecting');

    this.socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 3,
      reconnectionDelay: 2500,
    });

    this.socket.on('connect', () => {
      this.setStatus('connected');
    });

    this.socket.on('disconnect', (reason) => {
      this.setStatus('disconnected', reason);
    });

    this.socket.on('connect_error', (err) => {
      this.setStatus('error', err.message || 'Socket server unreachable');
    });

    const handleBookingEvent = (payload: SocketBookingEvent) => {
      if (!this.rememberEvent(payload.eventId)) return;
      this.bookingListeners.forEach((cb) => cb(payload));
    };

    this.socket.on('booking:new', handleBookingEvent);
    this.socket.on('booking:accepted', handleBookingEvent);
    this.socket.on('booking:rejected', handleBookingEvent);
    this.socket.on('booking:status_changed', handleBookingEvent);

    this.socket.on('notification:new', (payload: SocketNotificationEvent) => {
      if (!this.rememberEvent(payload.eventId)) return;
      this.notificationListeners.forEach((cb) => cb(payload));
    });
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
    this.setStatus('disconnected');
  }

  getStatus(): SocketConnectionStatus {
    return this.status;
  }

  onStatusChange(listener: StatusListener): () => void {
    this.statusListeners.add(listener);
    listener(this.status);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  onBookingEvent(listener: BookingListener): () => void {
    this.bookingListeners.add(listener);
    return () => {
      this.bookingListeners.delete(listener);
    };
  }

  onNotification(listener: NotificationListener): () => void {
    this.notificationListeners.add(listener);
    return () => {
      this.notificationListeners.delete(listener);
    };
  }
}

export const socketService = new SahulatSocketService();

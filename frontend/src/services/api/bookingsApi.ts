import { apiRequest } from './apiClient';
import type { Booking, BookingDraft, BookingStatus, PaginatedResponse, ReviewItem } from '@/types';

/**
 * Documented API Contract — Bookings (`/bookings`)
 * - POST  /bookings
 * - GET   /bookings/me
 * - GET   /bookings/provider
 * - GET   /bookings/:id
 * - GET   /bookings/track/:referenceCode
 * - PATCH /bookings/:id/status
 * - POST  /bookings/:id/cancel
 * - POST  /bookings/:id/review
 */
export const bookingsApi = {
  createBooking(payload: BookingDraft): Promise<{ booking: Booking }> {
    return apiRequest<{ booking: Booking }>({
      method: 'POST',
      url: '/bookings',
      data: payload,
    });
  },

  getMyBookings(params?: { status?: BookingStatus; page?: number; limit?: number }): Promise<PaginatedResponse<Booking>> {
    return apiRequest<PaginatedResponse<Booking>>({
      method: 'GET',
      url: '/bookings/me',
      params,
    });
  },

  getProviderBookings(params?: { status?: BookingStatus; page?: number; limit?: number }): Promise<PaginatedResponse<Booking>> {
    return apiRequest<PaginatedResponse<Booking>>({
      method: 'GET',
      url: '/bookings/provider',
      params,
    });
  },

  getBookingById(bookingId: string): Promise<{ booking: Booking }> {
    return apiRequest<{ booking: Booking }>({
      method: 'GET',
      url: `/bookings/${bookingId}`,
    });
  },

  trackByReference(referenceCode: string): Promise<{ booking: Booking }> {
    return apiRequest<{ booking: Booking }>({
      method: 'GET',
      url: `/bookings/track/${encodeURIComponent(referenceCode.trim())}`,
    });
  },

  updateBookingStatus(
    bookingId: string,
    status: Extract<BookingStatus, 'Accepted' | 'Rejected' | 'In Progress' | 'Completed'>,
    note?: string
  ): Promise<{ booking: Booking }> {
    return apiRequest<{ booking: Booking }>({
      method: 'PATCH',
      url: `/bookings/${bookingId}/status`,
      data: { status, note },
    });
  },

  cancelBooking(bookingId: string, reason?: string): Promise<{ booking: Booking }> {
    return apiRequest<{ booking: Booking }>({
      method: 'POST',
      url: `/bookings/${bookingId}/cancel`,
      data: { reason },
    });
  },

  submitReview(
    bookingId: string,
    payload: { rating: number; comment: string }
  ): Promise<{ review: ReviewItem }> {
    return apiRequest<{ review: ReviewItem }>({
      method: 'POST',
      url: `/bookings/${bookingId}/review`,
      data: payload,
    });
  },

  getMyReviews(): Promise<{ reviews: ReviewItem[] }> {
    return apiRequest<{ reviews: ReviewItem[] }>({
      method: 'GET',
      url: '/reviews/me',
    });
  },
};

import { apiRequest } from './apiClient';
import type { Booking, WalletTransaction } from '@/types';

/**
 * Documented API Contract — Payments (`/payments`)
 * - POST /payments/wallet-pay (requires Idempotency-Key header to prevent duplicate charges)
 * - GET  /payments/:bookingId/status
 */
export interface WalletPaymentPayload {
  bookingId: string;
  amount: number;
}

export interface WalletPaymentResult {
  booking: Booking;
  transaction: WalletTransaction;
  newBalance: number;
}

export const paymentsApi = {
  payWithWallet(payload: WalletPaymentPayload, idempotencyKey: string): Promise<WalletPaymentResult> {
    return apiRequest<WalletPaymentResult>({
      method: 'POST',
      url: '/payments/wallet-pay',
      data: payload,
      headers: {
        'Idempotency-Key': idempotencyKey,
      },
    });
  },

  getPaymentStatus(bookingId: string): Promise<{ status: string; transaction?: WalletTransaction }> {
    return apiRequest<{ status: string; transaction?: WalletTransaction }>({
      method: 'GET',
      url: `/payments/${bookingId}/status`,
    });
  },
};

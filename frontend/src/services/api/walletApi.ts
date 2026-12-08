import { apiRequest } from './apiClient';
import type { PaginatedResponse, WalletSummary, WalletTransaction } from '@/types';

/**
 * Documented API Contract — Wallet (`/wallet`)
 * - GET  /wallet
 * - GET  /wallet/transactions
 * - POST /wallet/topup  (requires Idempotency-Key header)
 */
export interface TopUpPayload {
  amount: number;
  channel: 'JazzCash' | 'Easypaisa' | 'Bank Transfer' | 'Card';
}

export const walletApi = {
  getWalletSummary(): Promise<{ wallet: WalletSummary }> {
    return apiRequest<{ wallet: WalletSummary }>({
      method: 'GET',
      url: '/wallet',
    });
  },

  getTransactions(params?: { page?: number; limit?: number; type?: string }): Promise<PaginatedResponse<WalletTransaction>> {
    return apiRequest<PaginatedResponse<WalletTransaction>>({
      method: 'GET',
      url: '/wallet/transactions',
      params,
    });
  },

  topUpWallet(payload: TopUpPayload, idempotencyKey: string): Promise<{ wallet: WalletSummary; transaction: WalletTransaction }> {
    return apiRequest<{ wallet: WalletSummary; transaction: WalletTransaction }>({
      method: 'POST',
      url: '/wallet/topup',
      data: payload,
      headers: {
        'Idempotency-Key': idempotencyKey,
      },
    });
  },
};

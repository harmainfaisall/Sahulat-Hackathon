import { apiClient, apiRequest } from './apiClient';
import type {
  Booking,
  CustomerAdminRecord,
  PaginatedResponse,
  ProviderProfile,
  ServiceCategory,
  ServiceItem,
  VerificationRequestRecord,
  WalletTransaction,
} from '@/types';

/**
 * Documented API Contract — Admin (`/admin`)
 */
export interface AdminOverviewStats {
  totalCustomers: number;
  totalProviders: number;
  verifiedProviders: number;
  pendingVerifications: number;
  totalBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  platformRevenue: number;
}

export interface AdminOverviewResponse {
  stats: AdminOverviewStats;
  cityVolume?: Array<{ city: string; bookings: number; pct: number }>;
  recentBookings?: Booking[];
}

export interface AdminAnalyticsResponse {
  stats: AdminOverviewStats;
  categoryShare: Array<{ name: string; revenue: number; bookings: number; pct: number }>;
  monthlyGmv: Array<{ month: string; value: number }>;
  metrics: {
    avgBookingValue: number;
    completionRate: number;
    repeatHouseholdRate: number;
  };
}

export interface PlatformSettingsPayload {
  customerPlatformFeePercent: number;
  providerCommissionPercent: number;
  freeCancelCutoffHours: number;
  supportEmail: string;
  supportHotline: string;
}

export const adminApi = {
  getOverview(): Promise<AdminOverviewResponse> {
    return apiRequest<AdminOverviewResponse>({
      method: 'GET',
      url: '/admin/overview',
    });
  },

  getAnalytics(): Promise<AdminAnalyticsResponse> {
    return apiRequest<AdminAnalyticsResponse>({
      method: 'GET',
      url: '/admin/analytics',
    });
  },

  getCustomers(params?: {
    search?: string;
    city?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<CustomerAdminRecord>> {
    return apiRequest<PaginatedResponse<CustomerAdminRecord>>({
      method: 'GET',
      url: '/admin/customers',
      params,
    });
  },

  updateCustomerStatus(customerId: string, status: 'active' | 'suspended'): Promise<{ customer: CustomerAdminRecord }> {
    return apiRequest<{ customer: CustomerAdminRecord }>({
      method: 'PATCH',
      url: `/admin/customers/${customerId}/status`,
      data: { status },
    });
  },

  getProviders(params?: {
    search?: string;
    status?: string;
    category?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<ProviderProfile>> {
    return apiRequest<PaginatedResponse<ProviderProfile>>({
      method: 'GET',
      url: '/admin/providers',
      params,
    });
  },

  updateProviderVerification(
    providerId: string,
    decision: 'verified' | 'rejected' | 'unverified',
    notes?: string
  ): Promise<{ provider: ProviderProfile }> {
    return apiRequest<{ provider: ProviderProfile }>({
      method: 'PATCH',
      url: `/admin/providers/${providerId}/verification`,
      data: { decision, notes },
    });
  },

  getVerificationQueue(status = 'pending'): Promise<{ requests: VerificationRequestRecord[] }> {
    return apiRequest<{ requests: VerificationRequestRecord[] }>({
      method: 'GET',
      url: '/admin/verifications',
      params: { status },
    });
  },

  reviewVerification(
    requestId: string,
    decision: 'verified' | 'rejected',
    notes?: string
  ): Promise<{ request: VerificationRequestRecord }> {
    return apiRequest<{ request: VerificationRequestRecord }>({
      method: 'PATCH',
      url: `/admin/verifications/${requestId}`,
      data: { decision, notes },
    });
  },

  async fetchVerificationDocumentBlob(requestId: string, filename: string): Promise<Blob> {
    const response = await apiClient.request<Blob>({
      method: 'GET',
      url: `/admin/verifications/${requestId}/documents/${encodeURIComponent(filename)}`,
      responseType: 'blob',
    });
    return response.data;
  },

  getAllBookings(params?: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<Booking>> {
    return apiRequest<PaginatedResponse<Booking>>({
      method: 'GET',
      url: '/admin/bookings',
      params,
    });
  },

  getAllTransactions(params?: {
    search?: string;
    type?: string;
    page?: number;
    limit?: number;
  }): Promise<
    PaginatedResponse<WalletTransaction> & {
      summary?: { grossVolume: number; activeWalletFloat: number };
    }
  > {
    return apiRequest<
      PaginatedResponse<WalletTransaction> & {
        summary?: { grossVolume: number; activeWalletFloat: number };
      }
    >({
      method: 'GET',
      url: '/admin/transactions',
      params,
    });
  },

  createCategory(payload: Pick<ServiceCategory, 'name' | 'tagline' | 'startingPrice' | 'accentColor'>): Promise<{ category: ServiceCategory }> {
    return apiRequest<{ category: ServiceCategory }>({
      method: 'POST',
      url: '/admin/categories',
      data: payload,
    });
  },

  toggleServiceStatus(serviceId: string, isActive: boolean): Promise<{ service: ServiceItem }> {
    return apiRequest<{ service: ServiceItem }>({
      method: 'PATCH',
      url: `/admin/services/${serviceId}`,
      data: { isActive },
    });
  },

  getSettings(): Promise<{ settings: PlatformSettingsPayload }> {
    return apiRequest<{ settings: PlatformSettingsPayload }>({
      method: 'GET',
      url: '/admin/settings',
    });
  },

  updateSettings(payload: Partial<PlatformSettingsPayload>): Promise<{ settings: PlatformSettingsPayload }> {
    return apiRequest<{ settings: PlatformSettingsPayload }>({
      method: 'PUT',
      url: '/admin/settings',
      data: payload,
    });
  },
};

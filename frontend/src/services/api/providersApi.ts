import { apiRequest } from './apiClient';
import type {
  AvailabilityDay,
  PaginatedResponse,
  ProviderProfile,
  ProviderServiceOffering,
  ReviewItem,
  VerificationRequestRecord,
  WalletTransaction,
} from '@/types';

/**
 * Documented API Contract — Providers (`/providers`)
 */
export interface ProviderQueryParams {
  search?: string;
  category?: string;
  city?: string;
  minRating?: number;
  maxPrice?: number;
  verifiedOnly?: boolean;
  sort?: 'rating_desc' | 'price_asc' | 'experience_desc' | 'jobs_desc';
  page?: number;
  limit?: number;
}

export interface ProviderSettlementRecord {
  id: string;
  reference: string;
  period: string;
  jobsCount: number;
  grossAmount: number;
  platformFee: number;
  netPayout: number;
  status: 'paid' | 'processing';
  paidAt: string;
}

export interface ProviderEarningsData {
  availableNetBalance: number;
  thirtyDayRevenue: number;
  pendingClearance: number;
  lifetimeGross: number;
  lifetimeCommission: number;
  lifetimePaidOut: number;
  weeklyEarnings: Array<{ day: string; pkr: number }>;
  settlements: ProviderSettlementRecord[];
  payoutTransactions: WalletTransaction[];
}

export const providersApi = {
  getProviders(params?: ProviderQueryParams): Promise<PaginatedResponse<ProviderProfile>> {
    return apiRequest<PaginatedResponse<ProviderProfile>>({
      method: 'GET',
      url: '/providers',
      params,
    });
  },

  getProviderById(providerId: string): Promise<{ provider: ProviderProfile }> {
    return apiRequest<{ provider: ProviderProfile }>({
      method: 'GET',
      url: `/providers/${providerId}`,
    });
  },

  getProviderReviews(providerId: string): Promise<{ reviews: ReviewItem[] }> {
    return apiRequest<{ reviews: ReviewItem[] }>({
      method: 'GET',
      url: `/providers/${providerId}/reviews`,
    });
  },

  getMyProfile(): Promise<{
    provider: ProviderProfile;
    verificationRequest?: VerificationRequestRecord | null;
  }> {
    return apiRequest<{
      provider: ProviderProfile;
      verificationRequest?: VerificationRequestRecord | null;
    }>({
      method: 'GET',
      url: '/providers/me',
    });
  },

  getMyEarnings(): Promise<{ earnings: ProviderEarningsData }> {
    return apiRequest<{ earnings: ProviderEarningsData }>({
      method: 'GET',
      url: '/providers/me/earnings',
    });
  },

  uploadVerificationDocuments(
    formData: FormData
  ): Promise<{ request: VerificationRequestRecord }> {
    return apiRequest<{ request: VerificationRequestRecord }>({
      method: 'POST',
      url: '/providers/me/verification-documents',
      data: formData,
      headers: {
        'Content-Type': undefined,
      },
    });
  },

  replyToReview(reviewId: string, reply: string): Promise<{ review: ReviewItem }> {
    return apiRequest<{ review: ReviewItem }>({
      method: 'PATCH',
      url: `/reviews/${reviewId}/reply`,
      data: { reply },
    });
  },

  updateMyProviderProfile(payload: Partial<ProviderProfile>): Promise<{ provider: ProviderProfile }> {
    return apiRequest<{ provider: ProviderProfile }>({
      method: 'PATCH',
      url: '/providers/me/profile',
      data: payload,
    });
  },

  updateMyOfferings(offerings: ProviderServiceOffering[]): Promise<{ offerings: ProviderServiceOffering[] }> {
    return apiRequest<{ offerings: ProviderServiceOffering[] }>({
      method: 'PUT',
      url: '/providers/me/services',
      data: { offerings },
    });
  },

  updateMyAvailability(
    weeklyAvailability: AvailabilityDay[],
    serviceAreas: string[]
  ): Promise<{ weeklyAvailability: AvailabilityDay[]; serviceAreas: string[] }> {
    return apiRequest<{ weeklyAvailability: AvailabilityDay[]; serviceAreas: string[] }>({
      method: 'PUT',
      url: '/providers/me/availability',
      data: { weeklyAvailability, serviceAreas },
    });
  },
};

import { apiRequest } from './apiClient';
import type { ReviewItem } from '@/types';

export interface ContactInquiryPayload {
  name: string;
  email: string;
  city: string;
  topic: string;
  message: string;
}

export const publicApi = {
  submitContact(payload: ContactInquiryPayload): Promise<{ message: string; inquiryId: string }> {
    return apiRequest<{ message: string; inquiryId: string }>({
      method: 'POST',
      url: '/contact',
      data: payload,
    });
  },

  getFeaturedReviews(limit = 4): Promise<{ reviews: ReviewItem[] }> {
    return apiRequest<{ reviews: ReviewItem[] }>({
      method: 'GET',
      url: '/reviews/featured',
      params: { limit },
    });
  },
};

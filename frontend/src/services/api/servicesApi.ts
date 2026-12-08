import { apiRequest } from './apiClient';
import type { PaginatedResponse, ProviderProfile, ServiceCategory, ServiceItem } from '@/types';

/**
 * Documented API Contract — Services (`/services`)
 * - GET /services/categories
 * - GET /services
 * - GET /services/:id
 */
export interface ServiceQueryParams {
  search?: string;
  category?: string;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  verifiedOnly?: boolean;
  includeInactive?: boolean;
  sort?: 'popular' | 'price_asc' | 'price_desc' | 'rating_desc';
  page?: number;
  limit?: number;
}

export const servicesApi = {
  getCategories(): Promise<{ categories: ServiceCategory[] }> {
    return apiRequest<{ categories: ServiceCategory[] }>({
      method: 'GET',
      url: '/services/categories',
    });
  },

  getServices(params?: ServiceQueryParams): Promise<PaginatedResponse<ServiceItem>> {
    return apiRequest<PaginatedResponse<ServiceItem>>({
      method: 'GET',
      url: '/services',
      params,
    });
  },

  getServiceById(serviceId: string): Promise<{
    service: ServiceItem;
    related: ServiceItem[];
    providers?: ProviderProfile[];
  }> {
    return apiRequest<{
      service: ServiceItem;
      related: ServiceItem[];
      providers?: ProviderProfile[];
    }>({
      method: 'GET',
      url: `/services/${serviceId}`,
    });
  },
};

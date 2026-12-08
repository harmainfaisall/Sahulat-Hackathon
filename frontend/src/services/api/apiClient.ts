import axios, { AxiosError, type AxiosRequestConfig } from 'axios';
import type { ApiErrorPayload } from '@/types';
import { authStorage } from '@/utils/storage';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

export function onUnauthorizedSession(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = authStorage.getToken();
    if (token && authStorage.getSessionMode() === 'api') {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export function normalizeApiError(error: unknown): ApiErrorPayload {
  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<{
      message?: string;
      code?: string;
      errors?: Record<string, string>;
    }>;

    if (!axiosErr.response) {
      return {
        status: 0,
        message:
          'Unable to reach the Sahulat backend server. Verify VITE_API_URL or ensure the backend API is running.',
        code: 'BACKEND_UNREACHABLE',
        isNetworkError: true,
      };
    }

    return {
      status: axiosErr.response.status,
      message:
        axiosErr.response.data?.message ||
        axiosErr.message ||
        'An unexpected server error occurred.',
      code: axiosErr.response.data?.code,
      errors: axiosErr.response.data?.errors,
      isNetworkError: false,
    };
  }

  return {
    status: 500,
    message: error instanceof Error ? error.message : 'Unexpected client error.',
    isNetworkError: false,
  };
}

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const normalized = normalizeApiError(error);
    if (normalized.status === 401 && authStorage.getSessionMode() === 'api') {
      authStorage.clear();
      unauthorizedListeners.forEach((cb) => cb());
    }
    return Promise.reject(normalized);
  }
);

export async function apiRequest<T>(config: AxiosRequestConfig): Promise<T> {
  const response = await apiClient.request<T>(config);
  return response.data;
}

export { API_BASE_URL };

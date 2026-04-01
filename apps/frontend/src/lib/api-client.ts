import { useMemo } from 'react';

import { API_BASE_URL } from '@frontend/lib/constants';
import { useAuthStore } from '@frontend/stores/auth';

/**
 * API Error with additional context
 */
export class ApiError extends Error {
  public statusCode: number;
  public details?: any;

  constructor(message: string, statusCode = 500, details?: any) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

/**
 * Generic API response wrapper
 */
export interface ApiResponse<T = any> {
  data: T | null;
  error: ApiError | null;
  message?: string;
}

interface RequestConfig extends RequestInit {
  params?: Record<string, string | number | boolean>;
}

/**
 * HTTP client — tokens are managed via HTTP-only cookies (no manual injection).
 * Browser sends cookies automatically with credentials: 'include'.
 */
export class ApiClient {
  private baseUrl: string;
  private isRefreshing = false;
  private refreshPromise: Promise<boolean> | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  private async request<T>(endpoint: string, config: RequestConfig = {}, _isRetry = false): Promise<ApiResponse<T>> {
    try {
      const { params, headers: customHeaders, ...restConfig } = config;

      let url = `${this.baseUrl}${endpoint}`;
      if (params) {
        const searchParams = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
          searchParams.append(key, String(value));
        });
        url += `?${searchParams.toString()}`;
      }

      const headers = new Headers(customHeaders);
      headers.set('Content-Type', 'application/json');

      // Browser sends cookies automatically
      const response = await fetch(url, {
        ...restConfig,
        headers,
        credentials: 'include',
      });

      const data = await response.json();

      // Handle 401 — attempt cookie-based refresh and retry once
      if (response.status === 401 && !_isRetry && !endpoint.includes('/auth/refresh')) {
        const refreshed = await this.deduplicatedRefresh();
        if (refreshed) {
          return this.request<T>(endpoint, config, true);
        }
      }

      if (!response.ok) {
        return {
          data: null,
          error: new ApiError(
            data.message || `HTTP ${response.status}: ${response.statusText}`,
            response.status,
            data
          ),
          message: data.message,
        };
      }

      return {
        data,
        error: null,
        message: data.message,
      };
    } catch (error) {
      console.error('[ApiClient] Request error:', error);
      return {
        data: null,
        error:
          error instanceof ApiError
            ? error
            : new ApiError(
                error instanceof Error ? error.message : 'Unknown error occurred',
                0
              ),
      };
    }
  }

  async get<T>(endpoint: string, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...config, method: 'GET' });
  }

  async post<T>(endpoint: string, body?: any, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      ...config,
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  async put<T>(endpoint: string, body?: any, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      ...config,
      method: 'PUT',
      body: JSON.stringify(body),
    });
  }

  async patch<T>(endpoint: string, body?: any, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      ...config,
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  }

  async delete<T>(endpoint: string, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...config, method: 'DELETE' });
  }

  /**
   * Refresh via cookie — POST /auth/refresh sends the refresh_token cookie automatically.
   * On success, backend sets new cookies. On failure, logout.
   */
  private async deduplicatedRefresh(): Promise<boolean> {
    if (this.isRefreshing && this.refreshPromise) {
      return this.refreshPromise;
    }
    this.isRefreshing = true;
    this.refreshPromise = this.doRefresh().finally(() => {
      this.isRefreshing = false;
      this.refreshPromise = null;
    });
    return this.refreshPromise;
  }

  private async doRefresh(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      });
      if (!response.ok) {
        useAuthStore.getState().logout();
        window.location.href = '/auth/login';
        return false;
      }
      // Backend set new cookies — update user in store
      const result = await response.json();
      if (result.data?.user) {
        useAuthStore.getState().setAuth(result.data.user);
      }
      return true;
    } catch {
      useAuthStore.getState().logout();
      window.location.href = '/auth/login';
      return false;
    }
  }
}

export function useApiClient() {
  return useMemo(() => new ApiClient(API_BASE_URL), []);
}

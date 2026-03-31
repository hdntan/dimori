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
    Object.setPrototypeOf(this, ApiError.prototype); // Fix instanceof checks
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

/**
 * HTTP client configuration
 */

interface RequestConfig extends RequestInit {
  params?: Record<string, string | number | boolean>;
}

/**
 * Creates an authenticated API client that automatically injects Clerk tokens
 */
export class ApiClient {
  private baseUrl: string;
  private getToken: () => Promise<string | null>;
  private onRefreshNeeded: (() => Promise<boolean>) | null;
  private isRefreshing = false;
  private refreshPromise: Promise<boolean> | null = null;

  constructor(
    baseUrl: string,
    getToken: () => Promise<string | null>,
    onRefreshNeeded?: () => Promise<boolean>
  ) {
    this.baseUrl = baseUrl.replace(/\/$/, ''); // Remove trailing slash
    this.getToken = getToken;
    this.onRefreshNeeded = onRefreshNeeded ?? null;
  }

  /**
   * Makes an authenticated HTTP request to the backend
   */
  private async request<T>(endpoint: string, config: RequestConfig = {}, _isRetry = false): Promise<ApiResponse<T>> {
    try {
      const { params, headers: customHeaders, ...restConfig } = config;

      // Build URL with query parameters
      let url = `${this.baseUrl}${endpoint}`;
      if (params) {
        const searchParams = new URLSearchParams();
        Object.entries(params).forEach(([key, value]) => {
          searchParams.append(key, String(value));
        });
        url += `?${searchParams.toString()}`;
      }

      // Get Clerk authentication token
      const token = await this.getToken();

      // Prepare headers
      const headers = new Headers(customHeaders);
      headers.set('Content-Type', 'application/json');
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }

      // Make the request
      const response = await fetch(url, {
        ...restConfig,
        headers,
      });

      // Parse response
      const data = await response.json();

      // Handle 401 — attempt token refresh and retry once (no infinite loops)
      if (response.status === 401 && !_isRetry && this.onRefreshNeeded && !endpoint.includes('/auth/refresh')) {
        const refreshed = await this.deduplicatedRefresh();
        if (refreshed) {
          return this.request<T>(endpoint, config, true);
        }
      }

      // Handle HTTP errors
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
                0 // Network error
              ),
      };
    }
  }

  /**
   * Makes a GET request
   */
  async get<T>(endpoint: string, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...config, method: 'GET' });
  }

  /**
   * Makes a POST request
   */
  async post<T>(endpoint: string, body?: any, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      ...config,
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  /**
   * Makes a PUT request
   */
  async put<T>(endpoint: string, body?: any, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      ...config,
      method: 'PUT',
      body: JSON.stringify(body),
    });
  }

  /**
   * Makes a PATCH request
   */
  async patch<T>(endpoint: string, body?: any, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      ...config,
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  }

  /**
   * Makes a DELETE request
   */
  async delete<T>(endpoint: string, config?: RequestConfig): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...config, method: 'DELETE' });
  }

  /**
   * Deduplicates concurrent refresh attempts — only one refresh request at a time
   */
  private async deduplicatedRefresh(): Promise<boolean> {
    if (this.isRefreshing && this.refreshPromise) {
      return this.refreshPromise;
    }
    this.isRefreshing = true;
    this.refreshPromise = this.onRefreshNeeded!().finally(() => {
      this.isRefreshing = false;
      this.refreshPromise = null;
    });
    return this.refreshPromise;
  }
}

export function useApiClient() {
  return useMemo(() => {
    return new ApiClient(
      API_BASE_URL,
      () => {
        const token = localStorage.getItem('auth-token');
        return Promise.resolve(token);
      },
      async () => {
        const refreshToken = localStorage.getItem('refresh-token');
        if (!refreshToken) {
          useAuthStore.getState().logout();
          return false;
        }
        try {
          const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken }),
          });
          if (!response.ok) {
            useAuthStore.getState().logout();
            window.location.href = '/auth/login';
            return false;
          }
          const result = await response.json();
          const { accessToken, refreshToken: newRefresh, user } = result.data;
          useAuthStore.getState().setAuth(accessToken, newRefresh, user);
          return true;
        } catch {
          useAuthStore.getState().logout();
          window.location.href = '/auth/login';
          return false;
        }
      }
    );
  }, []);
}

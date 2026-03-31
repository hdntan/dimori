import type { ApiClient, ApiResponse } from '@frontend/lib/api-client';
import type { AuthResponse, User } from '@frontend/types/auth';

export async function login(
  apiClient: ApiClient,
  data: { username: string; password: string }
): Promise<ApiResponse<{ data: AuthResponse }>> {
  return apiClient.post('/auth/login', data);
}

export async function register(
  apiClient: ApiClient,
  data: { username: string; password: string; displayName?: string }
): Promise<ApiResponse<{ data: AuthResponse }>> {
  return apiClient.post('/auth/register', data);
}

export async function getProfile(apiClient: ApiClient): Promise<ApiResponse<{ data: User }>> {
  return apiClient.get('/auth/profile');
}

export async function updateProfile(
  apiClient: ApiClient,
  data: { displayName?: string }
): Promise<ApiResponse<{ data: User }>> {
  return apiClient.put('/auth/profile', data);
}

export async function changePassword(
  apiClient: ApiClient,
  data: { currentPassword: string; newPassword: string }
): Promise<ApiResponse<unknown>> {
  return apiClient.post('/auth/change-password', data);
}

export async function refreshToken(
  apiClient: ApiClient,
  data: { refreshToken: string }
): Promise<ApiResponse<{ data: AuthResponse }>> {
  return apiClient.post('/auth/refresh', data);
}

export async function logoutServer(apiClient: ApiClient): Promise<ApiResponse<unknown>> {
  return apiClient.post('/auth/logout');
}

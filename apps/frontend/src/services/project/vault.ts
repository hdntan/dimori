import type { ApiClient, ApiResponse } from '@frontend/lib/api-client';

export async function getVaultStatus(
  apiClient: ApiClient,
  workspaceId: string
): Promise<ApiResponse<any>> {
  return apiClient.get(`/vault/status?workspaceId=${workspaceId}`);
}

export async function setupVault(
  apiClient: ApiClient,
  data: { workspaceId: string; superPassword: string }
): Promise<ApiResponse<any>> {
  return apiClient.post('/vault/setup', data);
}

export async function verifyVaultPassword(
  apiClient: ApiClient,
  data: { workspaceId: string; superPassword: string }
): Promise<ApiResponse<any>> {
  return apiClient.post('/vault/verify', data);
}

export async function changeVaultPassword(
  apiClient: ApiClient,
  data: { workspaceId: string; currentPassword: string; newPassword: string }
): Promise<ApiResponse<any>> {
  return apiClient.post('/vault/change-password', data);
}

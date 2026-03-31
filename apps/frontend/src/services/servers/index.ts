import type { ApiClient, ApiResponse } from '@frontend/lib/api-client';
import type { CreateServerInput, Server, UpdateServerInput } from '@frontend/types/server';

export async function getServers(
  apiClient: ApiClient,
  workspaceId: string
): Promise<ApiResponse<{ data: Server[] }>> {
  return apiClient.get(`/workspaces/${workspaceId}/servers`);
}

export async function getServer(
  apiClient: ApiClient,
  workspaceId: string,
  serverId: string
): Promise<ApiResponse<{ data: Server }>> {
  return apiClient.get(`/workspaces/${workspaceId}/servers/${serverId}`);
}

export async function createServer(
  apiClient: ApiClient,
  workspaceId: string,
  data: CreateServerInput
): Promise<ApiResponse<{ data: Server }>> {
  return apiClient.post(`/workspaces/${workspaceId}/servers`, data);
}

export async function updateServer(
  apiClient: ApiClient,
  workspaceId: string,
  serverId: string,
  data: UpdateServerInput
): Promise<ApiResponse<{ data: Server }>> {
  return apiClient.put(`/workspaces/${workspaceId}/servers/${serverId}`, data);
}

export async function deleteServer(
  apiClient: ApiClient,
  workspaceId: string,
  serverId: string
): Promise<ApiResponse<unknown>> {
  return apiClient.delete(`/workspaces/${workspaceId}/servers/${serverId}`);
}

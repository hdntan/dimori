import type { ApiClient, ApiResponse } from '@frontend/lib/api-client';

export async function getWorkspaceMembers(
  apiClient: ApiClient,
  workspaceId: string
): Promise<ApiResponse<any>> {
  return apiClient.get(`/workspaces/${workspaceId}/members`);
}

export async function createMember(
  apiClient: ApiClient,
  workspaceId: string,
  data: { username: string; password: string; displayName?: string; role?: string }
): Promise<ApiResponse<any>> {
  return apiClient.post(`/workspaces/${workspaceId}/members`, data);
}

export async function bulkCreateMembers(
  apiClient: ApiClient,
  workspaceId: string,
  members: { username: string; password: string; displayName?: string; role?: string }[]
): Promise<ApiResponse<any>> {
  return apiClient.post(`/workspaces/${workspaceId}/members/bulk`, { members });
}

export async function updateMember(
  apiClient: ApiClient,
  workspaceId: string,
  userId: string,
  data: { displayName?: string; role?: string; password?: string }
): Promise<ApiResponse<any>> {
  return apiClient.put(`/workspaces/${workspaceId}/members/${userId}`, data);
}

export async function removeMember(
  apiClient: ApiClient,
  workspaceId: string,
  userId: string
): Promise<ApiResponse<any>> {
  return apiClient.delete(`/workspaces/${workspaceId}/members/${userId}`);
}

export async function activateMember(
  apiClient: ApiClient,
  workspaceId: string,
  userId: string,
  isActive: boolean
): Promise<ApiResponse<any>> {
  return apiClient.put(`/workspaces/${workspaceId}/members/${userId}/activate`, { isActive });
}

export async function updateWorkspace(
  apiClient: ApiClient,
  workspaceId: string,
  data: { name: string }
): Promise<ApiResponse<any>> {
  return apiClient.put(`/workspaces/${workspaceId}`, data);
}

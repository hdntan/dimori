import type { ApiClient, ApiResponse } from '@frontend/lib/api-client';
import type { TechStack } from '@frontend/types/tech-stack';

export async function getTechStacks(
  apiClient: ApiClient,
  workspaceId: string
): Promise<ApiResponse<{ data: TechStack[] }>> {
  return apiClient.get(`/workspaces/${workspaceId}/tech-stacks`);
}

export async function createTechStack(
  apiClient: ApiClient,
  workspaceId: string,
  data: { name: string; color?: string }
): Promise<ApiResponse<{ data: TechStack }>> {
  return apiClient.post(`/workspaces/${workspaceId}/tech-stacks`, data);
}

export async function deleteTechStack(
  apiClient: ApiClient,
  workspaceId: string,
  techStackId: string
): Promise<ApiResponse<unknown>> {
  return apiClient.delete(`/workspaces/${workspaceId}/tech-stacks/${techStackId}`);
}

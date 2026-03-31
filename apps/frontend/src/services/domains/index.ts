import type { ApiClient, ApiResponse } from '@frontend/lib/api-client';
import type { CreateDomainInput, Domain, UpdateDomainInput } from '@frontend/types/domain';

export async function getDomains(
  apiClient: ApiClient,
  workspaceId: string
): Promise<ApiResponse<{ data: Domain[] }>> {
  return apiClient.get(`/workspaces/${workspaceId}/domains`);
}

export async function getDomain(
  apiClient: ApiClient,
  workspaceId: string,
  domainId: string
): Promise<ApiResponse<{ data: Domain }>> {
  return apiClient.get(`/workspaces/${workspaceId}/domains/${domainId}`);
}

export async function createDomain(
  apiClient: ApiClient,
  workspaceId: string,
  data: CreateDomainInput
): Promise<ApiResponse<{ data: Domain }>> {
  return apiClient.post(`/workspaces/${workspaceId}/domains`, data);
}

export async function updateDomain(
  apiClient: ApiClient,
  workspaceId: string,
  domainId: string,
  data: UpdateDomainInput
): Promise<ApiResponse<{ data: Domain }>> {
  return apiClient.put(`/workspaces/${workspaceId}/domains/${domainId}`, data);
}

export async function deleteDomain(
  apiClient: ApiClient,
  workspaceId: string,
  domainId: string
): Promise<ApiResponse<unknown>> {
  return apiClient.delete(`/workspaces/${workspaceId}/domains/${domainId}`);
}

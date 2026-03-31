import type { ApiClient, ApiResponse } from '@frontend/lib/api-client';

export interface SearchResults {
  projects: { id: string; name: string; description?: string; status: string }[];
  services: { id: string; name: string; type: string; projectId: string; projectName: string }[];
  members: { userId: string; username: string; displayName?: string; role: string }[];
  envKeys: { key: string; serviceId: string; serviceName: string; projectId: string; projectName: string; environment: string }[];
  servers: { id: string; name: string; ip_address: string; provider: string; status: string; region?: string }[];
  domains: { id: string; domain_name: string; registrar?: string; ssl_status: string; dns_provider?: string }[];
}

export async function searchWorkspace(
  apiClient: ApiClient,
  workspaceId: string,
  query: string,
  params?: { type?: string; status?: string }
): Promise<ApiResponse<any>> {
  const qs = new URLSearchParams();
  qs.set('q', query);
  qs.set('workspaceId', workspaceId);
  if (params?.type) qs.set('type', params.type);
  if (params?.status) qs.set('status', params.status);
  return apiClient.get(`/search?${qs.toString()}`);
}

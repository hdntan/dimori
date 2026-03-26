import type { ApiClient, ApiResponse } from '@frontend/lib/api-client';

export async function getProjectActivity(
  apiClient: ApiClient,
  projectId: string,
  params?: { limit?: number; offset?: number }
): Promise<ApiResponse<any>> {
  const query = new URLSearchParams();
  if (params?.limit) query.set('limit', String(params.limit));
  if (params?.offset) query.set('offset', String(params.offset));
  const qs = query.toString();
  return apiClient.get(`/projects/${projectId}/activity${qs ? `?${qs}` : ''}`);
}

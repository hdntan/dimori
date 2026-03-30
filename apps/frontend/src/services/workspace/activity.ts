import type { ApiClient, ApiResponse } from '@frontend/lib/api-client';

export async function getWorkspaceActivity(
  apiClient: ApiClient,
  workspaceId: string,
  params?: {
    limit?: number;
    offset?: number;
    projectId?: string;
    userId?: string;
    action?: string;
    since?: string;
  }
): Promise<ApiResponse<any>> {
  const query = new URLSearchParams();
  query.set('workspaceId', workspaceId);
  if (params?.limit) query.set('limit', String(params.limit));
  if (params?.offset) query.set('offset', String(params.offset));
  if (params?.projectId) query.set('projectId', params.projectId);
  if (params?.userId) query.set('userId', params.userId);
  if (params?.action) query.set('action', params.action);
  if (params?.since) query.set('since', params.since);
  return apiClient.get(`/activity?${query.toString()}`);
}

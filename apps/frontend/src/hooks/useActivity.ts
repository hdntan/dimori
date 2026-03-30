import { useQuery } from '@tanstack/react-query';
import { useApiClient } from '@frontend/lib/api-client';
import * as activityApi from '@frontend/services/workspace/activity';

export interface ActivityEntry {
  id: string;
  project_id: string;
  user_id: string;
  action: string;
  target_type?: string;
  target_id?: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

export const activityQueryKeys = {
  workspace: (workspaceId: string, filters?: Record<string, string>) =>
    ['activity', 'workspace', workspaceId, filters] as const,
};

export function useWorkspaceActivity(
  workspaceId: string | undefined,
  params?: {
    limit?: number;
    offset?: number;
    projectId?: string;
    userId?: string;
    action?: string;
    since?: string;
  }
) {
  const apiClient = useApiClient();
  return useQuery({
    queryKey: activityQueryKeys.workspace(workspaceId || '', params as any),
    queryFn: async () => {
      const result = await activityApi.getWorkspaceActivity(apiClient, workspaceId!, params);
      if (result.error) throw result.error;
      return (result.data as any)?.data as ActivityEntry[];
    },
    enabled: !!workspaceId,
    staleTime: 15_000,
  });
}

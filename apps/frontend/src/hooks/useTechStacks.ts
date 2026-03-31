import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiClient } from '@frontend/lib/api-client';
import * as techStacksApi from '@frontend/services/tech-stacks';
import type { TechStack } from '@frontend/types/tech-stack';

export const techStackQueryKeys = {
  all: ['tech-stacks'] as const,
  list: (workspaceId: string) => [...techStackQueryKeys.all, 'list', workspaceId] as const,
};

export function useTechStacks(workspaceId: string | undefined) {
  const apiClient = useApiClient();

  return useQuery({
    queryKey: techStackQueryKeys.list(workspaceId || ''),
    queryFn: async () => {
      const result = await techStacksApi.getTechStacks(apiClient, workspaceId!);
      if (result.error) throw result.error;
      return (result.data as any)?.data as TechStack[];
    },
    enabled: !!workspaceId,
    staleTime: 60_000,
  });
}

export function useCreateTechStack() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { workspaceId: string; name: string; color?: string }) => {
      const { workspaceId, ...rest } = data;
      const result = await techStacksApi.createTechStack(apiClient, workspaceId, rest);
      if (result.error) throw result.error;
      return (result.data as any)?.data as TechStack;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: techStackQueryKeys.list(variables.workspaceId) });
    },
  });
}

export function useDeleteTechStack() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { workspaceId: string; techStackId: string }) => {
      const result = await techStacksApi.deleteTechStack(apiClient, data.workspaceId, data.techStackId);
      if (result.error) throw result.error;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: techStackQueryKeys.list(variables.workspaceId) });
    },
  });
}

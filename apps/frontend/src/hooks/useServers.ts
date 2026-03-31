import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiClient } from '@frontend/lib/api-client';
import * as serversApi from '@frontend/services/servers';
import type { CreateServerInput, Server, UpdateServerInput } from '@frontend/types/server';

export const serverQueryKeys = {
  all: ['servers'] as const,
  list: (workspaceId: string) => [...serverQueryKeys.all, 'list', workspaceId] as const,
  detail: (workspaceId: string, serverId: string) =>
    [...serverQueryKeys.all, 'detail', workspaceId, serverId] as const,
};

export function useServers(workspaceId: string | undefined) {
  const apiClient = useApiClient();

  return useQuery({
    queryKey: serverQueryKeys.list(workspaceId || ''),
    queryFn: async () => {
      const result = await serversApi.getServers(apiClient, workspaceId!);
      if (result.error) throw result.error;
      return (result.data as any)?.data as Server[];
    },
    enabled: !!workspaceId,
    staleTime: 30_000,
  });
}

export function useCreateServer() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { workspaceId: string } & CreateServerInput) => {
      const { workspaceId, ...rest } = data;
      const result = await serversApi.createServer(apiClient, workspaceId, rest);
      if (result.error) throw result.error;
      return (result.data as any)?.data as Server;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: serverQueryKeys.list(variables.workspaceId) });
    },
  });
}

export function useUpdateServer() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { workspaceId: string; serverId: string } & UpdateServerInput) => {
      const { workspaceId, serverId, ...rest } = data;
      const result = await serversApi.updateServer(apiClient, workspaceId, serverId, rest);
      if (result.error) throw result.error;
      return (result.data as any)?.data as Server;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: serverQueryKeys.list(variables.workspaceId) });
    },
  });
}

export function useDeleteServer() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { workspaceId: string; serverId: string }) => {
      const result = await serversApi.deleteServer(apiClient, data.workspaceId, data.serverId);
      if (result.error) throw result.error;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: serverQueryKeys.list(variables.workspaceId) });
    },
  });
}

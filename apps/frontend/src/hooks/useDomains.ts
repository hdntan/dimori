import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiClient } from '@frontend/lib/api-client';
import * as domainsApi from '@frontend/services/domains';
import type { CreateDomainInput, Domain, UpdateDomainInput } from '@frontend/types/domain';

export const domainQueryKeys = {
  all: ['domains'] as const,
  list: (workspaceId: string) => [...domainQueryKeys.all, 'list', workspaceId] as const,
  detail: (workspaceId: string, domainId: string) =>
    [...domainQueryKeys.all, 'detail', workspaceId, domainId] as const,
};

export function useDomains(workspaceId: string | undefined) {
  const apiClient = useApiClient();

  return useQuery({
    queryKey: domainQueryKeys.list(workspaceId || ''),
    queryFn: async () => {
      const result = await domainsApi.getDomains(apiClient, workspaceId!);
      if (result.error) throw result.error;
      return (result.data as any)?.data as Domain[];
    },
    enabled: !!workspaceId,
    staleTime: 30_000,
  });
}

export function useCreateDomain() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { workspaceId: string } & CreateDomainInput) => {
      const { workspaceId, ...rest } = data;
      const result = await domainsApi.createDomain(apiClient, workspaceId, rest);
      if (result.error) throw result.error;
      return (result.data as any)?.data as Domain;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: domainQueryKeys.list(variables.workspaceId) });
    },
  });
}

export function useUpdateDomain() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { workspaceId: string; domainId: string } & UpdateDomainInput) => {
      const { workspaceId, domainId, ...rest } = data;
      const result = await domainsApi.updateDomain(apiClient, workspaceId, domainId, rest);
      if (result.error) throw result.error;
      return (result.data as any)?.data as Domain;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: domainQueryKeys.list(variables.workspaceId) });
    },
  });
}

export function useDeleteDomain() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { workspaceId: string; domainId: string }) => {
      const result = await domainsApi.deleteDomain(apiClient, data.workspaceId, data.domainId);
      if (result.error) throw result.error;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: domainQueryKeys.list(variables.workspaceId) });
    },
  });
}

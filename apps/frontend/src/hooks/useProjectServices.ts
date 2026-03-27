import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useProjectService } from '@frontend/hooks/useProjectService';
import type { ProjectService } from '@frontend/types/project';

export const serviceQueryKeys = {
  all: ['project-services'] as const,
  list: (projectId: string) => [...serviceQueryKeys.all, 'list', projectId] as const,
  detail: (projectId: string, serviceId: string) =>
    [...serviceQueryKeys.all, 'detail', projectId, serviceId] as const,
};

export function useProjectServices(projectId: string | undefined) {
  const service = useProjectService();

  return useQuery({
    queryKey: serviceQueryKeys.list(projectId || ''),
    queryFn: async () => {
      const result = await service.getProjectServices(projectId!);
      if (result.error) throw result.error;
      return (result.data as any)?.data as ProjectService[];
    },
    enabled: !!projectId,
    staleTime: 30_000,
  });
}

export function useCreateService() {
  const service = useProjectService();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ projectId, ...data }: { projectId: string } & Record<string, unknown>) => {
      const result = await service.createService(projectId, data);
      if (result.error) throw result.error;
      return (result.data as any)?.data as ProjectService;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: serviceQueryKeys.list(variables.projectId) });
    },
  });
}

export function useUpdateService() {
  const service = useProjectService();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      projectId,
      serviceId,
      ...data
    }: { projectId: string; serviceId: string } & Record<string, unknown>) => {
      const result = await service.updateService(projectId, serviceId, data);
      if (result.error) throw result.error;
      return (result.data as any)?.data as ProjectService;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: serviceQueryKeys.list(variables.projectId) });
    },
  });
}

export function useDeleteService() {
  const service = useProjectService();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ projectId, serviceId }: { projectId: string; serviceId: string }) => {
      const result = await service.deleteService(projectId, serviceId);
      if (result.error) throw result.error;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: serviceQueryKeys.list(variables.projectId) });
    },
  });
}

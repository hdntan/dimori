import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useProjectService } from '@frontend/hooks/useProjectService';
import type { Project } from '@frontend/types/project';

export const projectQueryKeys = {
  all: ['projects'] as const,
  list: (workspaceId: string) => [...projectQueryKeys.all, 'list', workspaceId] as const,
  detail: (id: string) => [...projectQueryKeys.all, 'detail', id] as const,
};

export function useProjects(workspaceId: string | undefined) {
  const service = useProjectService();

  return useQuery({
    queryKey: projectQueryKeys.list(workspaceId || ''),
    queryFn: async () => {
      const result = await service.getWorkspaceProjects(workspaceId!);
      if (result.error) throw result.error;
      return (result.data as any)?.data as Project[];
    },
    enabled: !!workspaceId,
    staleTime: 30_000,
  });
}

export function useProject(projectId: string | undefined) {
  const service = useProjectService();

  return useQuery({
    queryKey: projectQueryKeys.detail(projectId || ''),
    queryFn: async () => {
      const result = await service.getProjectById(projectId!);
      if (result.error) throw result.error;
      return (result.data as any)?.data as Project;
    },
    enabled: !!projectId,
  });
}

export function useCreateProject() {
  const service = useProjectService();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { workspaceId: string; name: string; description?: string; startDate?: string; endDate?: string }) => {
      const result = await service.createProject(data);
      if (result.error) throw result.error;
      return (result.data as any)?.data as Project;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: projectQueryKeys.list(variables.workspaceId) });
    },
  });
}

export function useUpdateProject() {
  const service = useProjectService();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      projectId,
      ...data
    }: {
      projectId: string;
      name?: string;
      description?: string;
      status?: string;
      startDate?: string;
      endDate?: string;
    }) => {
      const result = await service.updateProject(projectId, data);
      if (result.error) throw result.error;
      return (result.data as any)?.data as Project;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: projectQueryKeys.detail(data.id) });
      queryClient.invalidateQueries({ queryKey: projectQueryKeys.all });
    },
  });
}

export function useDeleteProject() {
  const service = useProjectService();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (projectId: string) => {
      const result = await service.deleteProject(projectId);
      if (result.error) throw result.error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: projectQueryKeys.all });
    },
  });
}

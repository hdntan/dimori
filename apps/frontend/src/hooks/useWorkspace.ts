import { useMemo } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiClient } from '@frontend/lib/api-client';
import * as workspaceApi from '@frontend/services/workspace';

export interface WorkspaceMember {
  userId: string;
  username: string;
  displayName?: string;
  role: string;
  isActive: boolean;
  createdAt: string;
}

export const workspaceQueryKeys = {
  all: ['workspace'] as const,
  members: (workspaceId: string) => [...workspaceQueryKeys.all, 'members', workspaceId] as const,
};

export function useWorkspaceMembers(workspaceId: string | undefined) {
  const apiClient = useApiClient();

  return useQuery({
    queryKey: workspaceQueryKeys.members(workspaceId || ''),
    queryFn: async () => {
      const result = await workspaceApi.getWorkspaceMembers(apiClient, workspaceId!);
      if (result.error) throw result.error;
      return (result.data as any)?.data as WorkspaceMember[];
    },
    enabled: !!workspaceId,
    staleTime: 30_000,
  });
}

export function useCreateMember() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      workspaceId: string;
      username: string;
      password: string;
      displayName?: string;
      role?: string;
    }) => {
      const { workspaceId, ...rest } = data;
      const result = await workspaceApi.createMember(apiClient, workspaceId, rest);
      if (result.error) throw result.error;
      return (result.data as any)?.data as WorkspaceMember;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: workspaceQueryKeys.members(variables.workspaceId) });
    },
  });
}

export function useBulkCreateMembers() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      workspaceId: string;
      members: { username: string; password: string; displayName?: string; role?: string }[];
    }) => {
      const result = await workspaceApi.bulkCreateMembers(apiClient, data.workspaceId, data.members);
      if (result.error) throw result.error;
      return (result.data as any)?.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: workspaceQueryKeys.members(variables.workspaceId) });
    },
  });
}

export function useUpdateMember() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      workspaceId: string;
      userId: string;
      displayName?: string;
      role?: string;
      password?: string;
    }) => {
      const { workspaceId, userId, ...rest } = data;
      const result = await workspaceApi.updateMember(apiClient, workspaceId, userId, rest);
      if (result.error) throw result.error;
      return (result.data as any)?.data as WorkspaceMember;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: workspaceQueryKeys.members(variables.workspaceId) });
    },
  });
}

export function useRemoveMember() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { workspaceId: string; userId: string }) => {
      const result = await workspaceApi.removeMember(apiClient, data.workspaceId, data.userId);
      if (result.error) throw result.error;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: workspaceQueryKeys.members(variables.workspaceId) });
    },
  });
}

export function useActivateMember() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { workspaceId: string; userId: string; isActive: boolean }) => {
      const result = await workspaceApi.activateMember(
        apiClient,
        data.workspaceId,
        data.userId,
        data.isActive
      );
      if (result.error) throw result.error;
      return (result.data as any)?.data as WorkspaceMember;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: workspaceQueryKeys.members(variables.workspaceId) });
    },
  });
}

export function useUpdateWorkspace() {
  const apiClient = useApiClient();

  return useMutation({
    mutationFn: async (data: { workspaceId: string; name: string }) => {
      const result = await workspaceApi.updateWorkspace(apiClient, data.workspaceId, {
        name: data.name,
      });
      if (result.error) throw result.error;
      return (result.data as any)?.data;
    },
  });
}

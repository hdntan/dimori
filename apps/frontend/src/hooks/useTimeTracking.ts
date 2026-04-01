import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiClient } from '@frontend/lib/api-client';
import * as timeApi from '@frontend/services/time-tracking';
import type { ClockStatus, TimeEntry } from '@frontend/types/time-tracking';

export const timeTrackingKeys = {
  all: ['time-tracking'] as const,
  status: (workspaceId: string) => [...timeTrackingKeys.all, 'status', workspaceId] as const,
  entries: (workspaceId: string, from?: string, to?: string, userId?: string) =>
    [...timeTrackingKeys.all, 'entries', workspaceId, from, to, userId] as const,
};

export function useClockStatus(workspaceId: string | undefined) {
  const apiClient = useApiClient();

  return useQuery({
    queryKey: timeTrackingKeys.status(workspaceId || ''),
    queryFn: async () => {
      const result = await timeApi.getClockStatus(apiClient, workspaceId!);
      if (result.error) throw result.error;
      return (result.data as any)?.data as ClockStatus;
    },
    enabled: !!workspaceId,
    refetchInterval: 60_000, // refresh every minute for live timer
    staleTime: 30_000,
  });
}

export function useClockIn() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { workspaceId: string; notes?: string }) => {
      const result = await timeApi.clockIn(apiClient, data.workspaceId, data.notes);
      if (result.error) throw result.error;
      return (result.data as any)?.data as TimeEntry;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: timeTrackingKeys.status(variables.workspaceId) });
      queryClient.invalidateQueries({ queryKey: timeTrackingKeys.all });
    },
  });
}

export function useClockOut() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { workspaceId: string }) => {
      const result = await timeApi.clockOut(apiClient, data.workspaceId);
      if (result.error) throw result.error;
      return (result.data as any)?.data as TimeEntry;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: timeTrackingKeys.status(variables.workspaceId) });
      queryClient.invalidateQueries({ queryKey: timeTrackingKeys.all });
    },
  });
}

export function useTimeEntries(
  workspaceId: string | undefined,
  params?: { from?: string; to?: string; userId?: string }
) {
  const apiClient = useApiClient();

  return useQuery({
    queryKey: timeTrackingKeys.entries(workspaceId || '', params?.from, params?.to, params?.userId),
    queryFn: async () => {
      const result = await timeApi.getTimeEntries(apiClient, workspaceId!, params);
      if (result.error) throw result.error;
      return (result.data as any)?.data as TimeEntry[];
    },
    enabled: !!workspaceId,
    staleTime: 30_000,
  });
}

export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

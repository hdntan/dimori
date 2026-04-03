import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiClient } from '@frontend/lib/api-client';
import * as timeApi from '@frontend/services/time-tracking';
import type { ClockStatus, OfficeLocation, TimeEntry } from '@frontend/types/time-tracking';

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
    refetchInterval: 30_000, // refresh every 30s for more responsive timer (#2 stale detection)
    staleTime: 15_000,
    retry: 2, // Retry on transient failures (#23)
  });
}

export function useClockIn() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { workspaceId: string; latitude: number; longitude: number; notes?: string; accuracy?: number }) => {
      const result = await timeApi.clockIn(apiClient, data.workspaceId, data.latitude, data.longitude, data.notes, data.accuracy);
      if (result.error) throw result.error;
      return (result.data as any)?.data as TimeEntry;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: timeTrackingKeys.status(variables.workspaceId) });
      queryClient.invalidateQueries({ queryKey: timeTrackingKeys.all });
    },
    retry: 1, // One retry for network resilience (#13)
    retryDelay: 2000,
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
    retry: 1, // One retry for network resilience (#23 server crash)
    retryDelay: 2000,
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
  if (minutes < 0) return '0m'; // Guard against negative durations (#20)
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/**
 * Format duration as HH:MM for compact display.
 */
export function formatDuration(minutes: number): string {
  if (minutes < 0) return '00:00';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Calculate work percentage against a target (default 8h/day).
 */
export function workPercentage(minutes: number, targetHours = 8): number {
  return Math.min(Math.round((minutes / (targetHours * 60)) * 100), 999);
}

/**
 * Check if a time entry crosses midnight (clock-in and clock-out on different dates).
 * Relevant for night shifts (#4 midnight crossover).
 */
export function isCrossMidnight(entry: { clock_in: string; clock_out: string | null }): boolean {
  if (!entry.clock_out) return false;
  const inDate = new Date(entry.clock_in).toISOString().slice(0, 10);
  const outDate = new Date(entry.clock_out).toISOString().slice(0, 10);
  return inDate !== outDate;
}

// Stale sessions (admin)
export function useStaleSessions(workspaceId: string | undefined, enabled = false) {
  const apiClient = useApiClient();
  return useQuery({
    queryKey: [...timeTrackingKeys.all, 'stale', workspaceId] as const,
    queryFn: async () => {
      const result = await timeApi.getStaleSessions(apiClient, workspaceId!);
      if (result.error) throw result.error;
      return (result.data as any)?.data as ClockStatus['currentEntry'][];
    },
    enabled: !!workspaceId && enabled,
    staleTime: 60_000,
  });
}

export function useForceClockOut() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { workspaceId: string; entryId: string }) => {
      const result = await timeApi.forceClockOut(apiClient, data.workspaceId, data.entryId);
      if (result.error) throw result.error;
      return (result.data as any)?.data as TimeEntry;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: timeTrackingKeys.all });
    },
  });
}

// Batch force clock-out (admin)
export function useBatchForceClockOut() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { workspaceId: string; entryIds: string[] }) => {
      const result = await timeApi.batchForceClockOut(apiClient, data.workspaceId, data.entryIds);
      if (result.error) throw result.error;
      return (result.data as any)?.data as { closed: number; failed: number };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: timeTrackingKeys.all });
    },
  });
}

// Admin edit entry
export function useAdminEditEntry() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      workspaceId: string;
      entryId: string;
      clock_in?: string;
      clock_out?: string;
      notes?: string;
      edit_reason?: string;
    }) => {
      const { workspaceId, entryId, ...rest } = data;
      const result = await timeApi.adminEditEntry(apiClient, workspaceId, entryId, rest);
      if (result.error) throw result.error;
      return (result.data as any)?.data as TimeEntry;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: timeTrackingKeys.all });
    },
  });
}

// Admin delete entry
export function useAdminDeleteEntry() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { workspaceId: string; entryId: string }) => {
      const result = await timeApi.adminDeleteEntry(apiClient, data.workspaceId, data.entryId);
      if (result.error) throw result.error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: timeTrackingKeys.all });
    },
  });
}

// Office locations
export const officeLocationKeys = {
  all: ['office-locations'] as const,
  list: (workspaceId: string) => [...officeLocationKeys.all, 'list', workspaceId] as const,
};

export function useOfficeLocations(workspaceId: string | undefined) {
  const apiClient = useApiClient();
  return useQuery({
    queryKey: officeLocationKeys.list(workspaceId || ''),
    queryFn: async () => {
      const result = await timeApi.getOfficeLocations(apiClient, workspaceId!);
      if (result.error) throw result.error;
      return (result.data as any)?.data as OfficeLocation[];
    },
    enabled: !!workspaceId,
    staleTime: 60_000,
  });
}

export function useCreateOfficeLocation() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { workspaceId: string; name: string; latitude: number; longitude: number; radiusMeters?: number }) => {
      const { workspaceId, ...rest } = data;
      const result = await timeApi.createOfficeLocation(apiClient, workspaceId, rest);
      if (result.error) throw result.error;
      return (result.data as any)?.data as OfficeLocation;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: officeLocationKeys.list(variables.workspaceId) });
    },
  });
}

export function useDeleteOfficeLocation() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { workspaceId: string; locationId: string }) => {
      const result = await timeApi.deleteOfficeLocation(apiClient, data.workspaceId, data.locationId);
      if (result.error) throw result.error;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: officeLocationKeys.list(variables.workspaceId) });
    },
  });
}

/**
 * Calculate break time between consecutive entries on the same day (#19 break tracking).
 * Returns total break minutes (gaps between clock-out and next clock-in).
 */
export function calculateBreakMinutes(dayEntries: { clock_in: string; clock_out: string | null }[]): number {
  if (dayEntries.length < 2) return 0;

  // Sort by clock_in ascending
  const sorted = [...dayEntries]
    .filter((e) => e.clock_out) // Only completed entries
    .sort((a, b) => new Date(a.clock_in).getTime() - new Date(b.clock_in).getTime());

  let breakTotal = 0;
  for (let i = 0; i < sorted.length - 1; i++) {
    const gapMs = new Date(sorted[i + 1].clock_in).getTime() - new Date(sorted[i].clock_out!).getTime();
    if (gapMs > 0 && gapMs < 4 * 60 * 60 * 1000) {
      // Only count gaps under 4 hours as breaks (longer gaps are likely off-shift)
      breakTotal += gapMs / 60000;
    }
  }
  return Math.round(breakTotal);
}

/**
 * Check if a date range spans a DST transition (#5/#6 DST awareness).
 * Returns true if the UTC offset differs between start and end of period.
 */
export function spansDSTTransition(start: string, end: string): boolean {
  const startOffset = new Date(start).getTimezoneOffset();
  const endOffset = new Date(end).getTimezoneOffset();
  return startOffset !== endOffset;
}

/**
 * Get current GPS position. Returns a promise with coordinates.
 */
export function getCurrentPosition(): Promise<{ latitude: number; longitude: number; accuracy?: number }> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy, // meters — useful for #11 GPS quality check
        });
      },
      (error) => {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            reject(new Error('Location permission denied. Please enable location access in your browser settings.'));
            break;
          case error.POSITION_UNAVAILABLE:
            reject(new Error('Location unavailable. Please try again.'));
            break;
          case error.TIMEOUT:
            reject(new Error('Location request timed out. Please try again.'));
            break;
          default:
            reject(new Error('Failed to get location.'));
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 } // 15s timeout, accept 60s cached position
    );
  });
}

import type { ApiClient, ApiResponse } from '@frontend/lib/api-client';
import type { ClockStatus, TimeEntry } from '@frontend/types/time-tracking';

export async function getClockStatus(
  apiClient: ApiClient,
  workspaceId: string
): Promise<ApiResponse<{ data: ClockStatus }>> {
  return apiClient.get(`/workspaces/${workspaceId}/time-tracking/status`);
}

export async function clockIn(
  apiClient: ApiClient,
  workspaceId: string,
  notes?: string
): Promise<ApiResponse<{ data: TimeEntry }>> {
  return apiClient.post(`/workspaces/${workspaceId}/time-tracking/clock-in`, { notes });
}

export async function clockOut(
  apiClient: ApiClient,
  workspaceId: string
): Promise<ApiResponse<{ data: TimeEntry }>> {
  return apiClient.post(`/workspaces/${workspaceId}/time-tracking/clock-out`);
}

export async function getTimeEntries(
  apiClient: ApiClient,
  workspaceId: string,
  params?: { from?: string; to?: string; userId?: string }
): Promise<ApiResponse<{ data: TimeEntry[] }>> {
  const qs = new URLSearchParams();
  if (params?.from) qs.set('from', params.from);
  if (params?.to) qs.set('to', params.to);
  if (params?.userId) qs.set('userId', params.userId);
  return apiClient.get(`/workspaces/${workspaceId}/time-tracking/entries?${qs.toString()}`);
}

export function getExportUrl(workspaceId: string, period: string): string {
  return `/api/workspaces/${workspaceId}/time-tracking/export?period=${period}`;
}

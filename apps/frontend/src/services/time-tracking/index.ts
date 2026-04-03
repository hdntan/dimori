import type { ApiClient, ApiResponse } from '@frontend/lib/api-client';
import type { ClockStatus, OfficeLocation, TimeEntry } from '@frontend/types/time-tracking';

export async function getClockStatus(
  apiClient: ApiClient,
  workspaceId: string
): Promise<ApiResponse<{ data: ClockStatus }>> {
  return apiClient.get(`/workspaces/${workspaceId}/time-tracking/status`);
}

export async function clockIn(
  apiClient: ApiClient,
  workspaceId: string,
  latitude: number,
  longitude: number,
  notes?: string,
  accuracy?: number
): Promise<ApiResponse<{ data: TimeEntry }>> {
  return apiClient.post(`/workspaces/${workspaceId}/time-tracking/clock-in`, { latitude, longitude, notes, accuracy });
}

// Office locations
export async function getOfficeLocations(
  apiClient: ApiClient,
  workspaceId: string
): Promise<ApiResponse<{ data: OfficeLocation[] }>> {
  return apiClient.get(`/workspaces/${workspaceId}/office-locations`);
}

export async function createOfficeLocation(
  apiClient: ApiClient,
  workspaceId: string,
  data: { name: string; latitude: number; longitude: number; radiusMeters?: number }
): Promise<ApiResponse<{ data: OfficeLocation }>> {
  return apiClient.post(`/workspaces/${workspaceId}/office-locations`, data);
}

export async function deleteOfficeLocation(
  apiClient: ApiClient,
  workspaceId: string,
  locationId: string
): Promise<ApiResponse<unknown>> {
  return apiClient.delete(`/workspaces/${workspaceId}/office-locations/${locationId}`);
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

export async function getStaleSessions(
  apiClient: ApiClient,
  workspaceId: string
): Promise<ApiResponse<{ data: TimeEntry[] }>> {
  return apiClient.get(`/workspaces/${workspaceId}/time-tracking/stale-sessions`);
}

export async function forceClockOut(
  apiClient: ApiClient,
  workspaceId: string,
  entryId: string
): Promise<ApiResponse<{ data: TimeEntry }>> {
  return apiClient.post(`/workspaces/${workspaceId}/time-tracking/force-clock-out/${entryId}`);
}

export async function batchForceClockOut(
  apiClient: ApiClient,
  workspaceId: string,
  entryIds: string[]
): Promise<ApiResponse<{ data: { closed: number; failed: number } }>> {
  return apiClient.post(`/workspaces/${workspaceId}/time-tracking/batch-force-clock-out`, { entryIds });
}

export async function adminEditEntry(
  apiClient: ApiClient,
  workspaceId: string,
  entryId: string,
  data: { clock_in?: string; clock_out?: string; notes?: string; edit_reason?: string }
): Promise<ApiResponse<{ data: TimeEntry }>> {
  return apiClient.post(`/workspaces/${workspaceId}/time-tracking/entries/${entryId}/edit`, data);
}

export async function getInconsistentEntries(
  apiClient: ApiClient,
  workspaceId: string
): Promise<ApiResponse<{ data: TimeEntry[] }>> {
  return apiClient.get(`/workspaces/${workspaceId}/time-tracking/inconsistent-entries`);
}

export async function adminDeleteEntry(
  apiClient: ApiClient,
  workspaceId: string,
  entryId: string
): Promise<ApiResponse<unknown>> {
  return apiClient.delete(`/workspaces/${workspaceId}/time-tracking/entries/${entryId}`);
}

export function getExportUrl(workspaceId: string, period: string): string {
  return `/api/workspaces/${workspaceId}/time-tracking/export?period=${period}`;
}

/**
 * Download export CSV via authenticated API client (#26 auth export).
 * Creates a blob URL and triggers browser download.
 */
export async function downloadExport(
  apiClient: ApiClient,
  workspaceId: string,
  period: string
): Promise<void> {
  const result = await apiClient.get(`/workspaces/${workspaceId}/time-tracking/export?period=${period}`);
  if (result.error) throw result.error;

  // For CSV download, the legacy getExportUrl approach uses window.open
  // which may not include auth headers. This authenticated version is safer.
  const blob = new Blob([result.data as any], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const periodLabel = period === '6month' ? '6-months' : period === 'year' ? '12-months' : 'monthly';
  const filename = `timesheet-${periodLabel}-${new Date().toISOString().slice(0, 10)}.csv`;

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

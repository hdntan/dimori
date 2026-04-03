export interface TimeEntry {
  id: string;
  workspace_id: string;
  user_id: string;
  clock_in: string;
  clock_out: string | null;
  duration_minutes: number | null;
  clock_in_lat: number | null;
  clock_in_lng: number | null;
  clock_in_location_name: string | null;
  notes: string | null;
  device_id: string | null;
  created_at: string;
  /** Backend may add warning metadata for long sessions */
  _warning?: 'long_session';
  /** Raw duration in seconds before rounding to minutes (#43 rounding transparency) */
  _raw_duration_seconds?: number;
}

export interface OfficeLocation {
  id: string;
  workspace_id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
  created_at: string;
}

export interface ClockStatus {
  currentEntry: TimeEntry | null;
  todayMinutes: number;
  /** Server timestamp for clock drift detection */
  serverTime?: string;
  /** Elapsed minutes for active session (server-calculated) */
  elapsedMinutes?: number;
}

/** Stale session — an open entry older than threshold (admin view) */
export interface StaleSession extends TimeEntry {
  elapsed_hours: number;
}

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
  created_at: string;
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
}

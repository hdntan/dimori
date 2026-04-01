export interface TimeEntry {
  id: string;
  workspace_id: string;
  user_id: string;
  clock_in: string;
  clock_out: string | null;
  duration_minutes: number | null;
  notes: string | null;
  created_at: string;
}

export interface ClockStatus {
  currentEntry: TimeEntry | null;
  todayMinutes: number;
}

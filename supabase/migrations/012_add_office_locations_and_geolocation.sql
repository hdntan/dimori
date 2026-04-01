-- Office locations configured by admin for geofenced clock-in
CREATE TABLE IF NOT EXISTS public.office_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  radius_meters INTEGER NOT NULL DEFAULT 50,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_office_locations_workspace_id ON public.office_locations(workspace_id);

-- RLS
ALTER TABLE public.office_locations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Workspace members can view office locations"
  ON public.office_locations FOR SELECT
  TO authenticated
  USING (private.is_workspace_member(auth.jwt()->>'sub', workspace_id));

CREATE POLICY "Service role manages office locations"
  ON public.office_locations FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Add geolocation columns to time_entries
ALTER TABLE public.time_entries
  ADD COLUMN IF NOT EXISTS clock_in_lat DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS clock_in_lng DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS clock_in_location_name TEXT;

-- Time tracking entries
CREATE TABLE IF NOT EXISTS public.time_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  clock_in TIMESTAMPTZ NOT NULL DEFAULT now(),
  clock_out TIMESTAMPTZ,
  duration_minutes INTEGER,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_time_entries_workspace_id ON public.time_entries(workspace_id);
CREATE INDEX idx_time_entries_user_id ON public.time_entries(user_id);
CREATE INDEX idx_time_entries_clock_in ON public.time_entries(clock_in DESC);

-- RLS
ALTER TABLE public.time_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Workspace members can view own time entries"
  ON public.time_entries FOR SELECT
  TO authenticated
  USING (
    private.is_workspace_member(auth.jwt()->>'sub', workspace_id)
  );

CREATE POLICY "Service role manages time entries"
  ON public.time_entries FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

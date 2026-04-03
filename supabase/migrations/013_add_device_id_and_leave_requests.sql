-- Add device_id to time_entries for buddy-punching prevention (#7)
ALTER TABLE public.time_entries
  ADD COLUMN IF NOT EXISTS device_id TEXT;

-- Leave requests for calendar cross-reference (#44)
CREATE TABLE IF NOT EXISTS public.leave_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  leave_type TEXT NOT NULL DEFAULT 'annual',  -- annual, sick, personal, unpaid, etc.
  status TEXT NOT NULL DEFAULT 'pending',      -- pending, approved, rejected, cancelled
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  reason TEXT,
  approved_by TEXT,                            -- user_id of approving admin
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT leave_end_after_start CHECK (end_date >= start_date)
);

CREATE INDEX idx_leave_requests_workspace_id ON public.leave_requests(workspace_id);
CREATE INDEX idx_leave_requests_user_id ON public.leave_requests(user_id);
CREATE INDEX idx_leave_requests_dates ON public.leave_requests(start_date, end_date);
CREATE INDEX idx_leave_requests_status ON public.leave_requests(status);

-- RLS
ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Workspace members can view own leave requests"
  ON public.leave_requests FOR SELECT
  TO authenticated
  USING (
    private.is_workspace_member(auth.jwt()->>'sub', workspace_id)
  );

CREATE POLICY "Service role manages leave requests"
  ON public.leave_requests FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

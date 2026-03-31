-- Workspace-level tech stack catalog
CREATE TABLE IF NOT EXISTS public.tech_stacks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT DEFAULT 'slate',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(workspace_id, name)
);

CREATE INDEX idx_tech_stacks_workspace_id ON public.tech_stacks(workspace_id);

-- RLS
ALTER TABLE public.tech_stacks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Workspace members can view tech stacks"
  ON public.tech_stacks FOR SELECT
  TO authenticated
  USING (
    private.is_workspace_member(auth.jwt()->>'sub', workspace_id)
  );

CREATE POLICY "Service role manages tech stacks"
  ON public.tech_stacks FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

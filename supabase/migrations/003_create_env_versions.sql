-- Migration: Env Version History
-- Stores encrypted snapshots of .env files for rollback

CREATE TABLE "env_versions" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "service_id" UUID NOT NULL REFERENCES "project_services"("id") ON DELETE CASCADE,
    "environment" TEXT NOT NULL,
    "version_number" INTEGER NOT NULL,
    "encrypted_content" JSONB NOT NULL,
    "created_by" TEXT NOT NULL DEFAULT (auth.jwt()->>'sub'),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE ("service_id", "environment", "version_number")
);

CREATE INDEX "idx_env_versions_service_id" ON "env_versions"("service_id");

-- RLS: workspace members can view versions for services they can access
ALTER TABLE "env_versions" ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION private.can_access_service(_user_id TEXT, _service_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM project_services ps
    JOIN projects p ON ps.project_id = p.id
    WHERE ps.id = _service_id
    AND ps.deleted_at IS NULL
    AND p.deleted_at IS NULL
    AND (
      private.is_workspace_member(_user_id, p.workspace_id)
      OR private.is_workspace_owner(_user_id, p.workspace_id)
    )
  );
$$;

GRANT EXECUTE ON FUNCTION private.can_access_service(TEXT, UUID) TO authenticated;

CREATE POLICY "Members can view env versions"
    ON "env_versions" FOR SELECT TO authenticated
    USING (private.can_access_service((auth.jwt()->>'sub')::text, service_id));

CREATE POLICY "Members can create env versions"
    ON "env_versions" FOR INSERT TO authenticated
    WITH CHECK (private.can_access_service((auth.jwt()->>'sub')::text, service_id));

-- Migration: Allow MEMBER role to write projects, services, and read vault

-- Projects: Allow members to create/update (not just admins)
DROP POLICY IF EXISTS "Projects insert policy" ON "projects";
CREATE POLICY "Projects insert policy" ON "projects"
  FOR INSERT TO authenticated
  WITH CHECK (
    private.is_workspace_member(auth.jwt()->>'sub', workspace_id)
  );

DROP POLICY IF EXISTS "Projects update policy" ON "projects";
CREATE POLICY "Projects update policy" ON "projects"
  FOR UPDATE TO authenticated
  USING (
    private.is_workspace_member(auth.jwt()->>'sub', workspace_id)
    AND deleted_at IS NULL
  );

DROP POLICY IF EXISTS "Projects delete policy" ON "projects";
CREATE POLICY "Projects delete policy" ON "projects"
  FOR DELETE TO authenticated
  USING (
    private.is_workspace_member(auth.jwt()->>'sub', workspace_id)
  );

-- Project services: Allow members to create/update/delete
DROP POLICY IF EXISTS "Services insert policy" ON "project_services";
CREATE POLICY "Services insert policy" ON "project_services"
  FOR INSERT TO authenticated
  WITH CHECK (
    private.can_access_project(auth.jwt()->>'sub', project_id)
  );

DROP POLICY IF EXISTS "Services update policy" ON "project_services";
CREATE POLICY "Services update policy" ON "project_services"
  FOR UPDATE TO authenticated
  USING (
    private.can_access_project(auth.jwt()->>'sub', project_id)
  );

DROP POLICY IF EXISTS "Services delete policy" ON "project_services";
CREATE POLICY "Services delete policy" ON "project_services"
  FOR DELETE TO authenticated
  USING (
    private.can_access_project(auth.jwt()->>'sub', project_id)
  );

-- Workspace vault: Allow all workspace members to SELECT (read vault to unlock)
DROP POLICY IF EXISTS "Vault select policy" ON "workspace_vault";
CREATE POLICY "Vault select policy" ON "workspace_vault"
  FOR SELECT TO authenticated
  USING (
    private.is_workspace_member(auth.jwt()->>'sub', workspace_id)
  );

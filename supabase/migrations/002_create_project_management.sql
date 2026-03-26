-- Migration: Project Management System
-- Creates projects, project_services, workspace_vault tables with RLS

-- ============================================================================
-- ENUMS
-- ============================================================================

DO $$ BEGIN
    CREATE TYPE "project_status" AS ENUM ('ACTIVE', 'ARCHIVED', 'ON_HOLD');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "service_type" AS ENUM ('BACKEND', 'FRONTEND', 'WORKER', 'DATABASE', 'CACHE', 'QUEUE', 'GATEWAY', 'OTHER');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- ============================================================================
-- TABLES
-- ============================================================================

CREATE TABLE "projects" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "workspace_id" UUID NOT NULL REFERENCES "workspaces"("id") ON DELETE CASCADE,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" "project_status" NOT NULL DEFAULT 'ACTIVE',
    "created_by" TEXT NOT NULL DEFAULT (auth.jwt()->>'sub'),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "deleted_at" TIMESTAMPTZ DEFAULT NULL
);

CREATE INDEX "idx_projects_workspace_id" ON "projects"("workspace_id");
CREATE INDEX "idx_projects_status" ON "projects"("status");
CREATE INDEX "idx_projects_deleted_at" ON "projects"("deleted_at") WHERE "deleted_at" IS NULL;

CREATE TRIGGER update_projects_updated_at
    BEFORE UPDATE ON "projects"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ---

CREATE TABLE "project_services" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "project_id" UUID NOT NULL REFERENCES "projects"("id") ON DELETE RESTRICT,
    "name" TEXT NOT NULL,
    "type" "service_type" NOT NULL DEFAULT 'OTHER',
    "description" TEXT,
    "server_info" TEXT,
    "ssh_command" TEXT,
    "tech_stack" TEXT[] DEFAULT '{}',
    "urls" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "env_encrypted" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "credentials_encrypted" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "key_version" INTEGER NOT NULL DEFAULT 1,
    "env_encrypted_v2" JSONB DEFAULT NULL,
    "credentials_encrypted_v2" JSONB DEFAULT NULL,
    "created_by" TEXT NOT NULL DEFAULT (auth.jwt()->>'sub'),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "deleted_at" TIMESTAMPTZ DEFAULT NULL
);

CREATE INDEX "idx_project_services_project_id" ON "project_services"("project_id");
CREATE INDEX "idx_project_services_type" ON "project_services"("type");

CREATE TRIGGER update_project_services_updated_at
    BEFORE UPDATE ON "project_services"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ---

CREATE TABLE "workspace_vault" (
    "workspace_id" UUID PRIMARY KEY REFERENCES "workspaces"("id") ON DELETE CASCADE,
    "password_hash" TEXT NOT NULL,
    "password_salt" TEXT NOT NULL,
    "created_by" TEXT NOT NULL DEFAULT (auth.jwt()->>'sub'),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER update_workspace_vault_updated_at
    BEFORE UPDATE ON "workspace_vault"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- SECURITY DEFINER HELPERS
-- ============================================================================

CREATE OR REPLACE FUNCTION private.can_access_project(_user_id TEXT, _project_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM projects p
    WHERE p.id = _project_id
    AND p.deleted_at IS NULL
    AND (
      private.is_workspace_member(_user_id, p.workspace_id)
      OR private.is_workspace_owner(_user_id, p.workspace_id)
    )
  );
$$;

CREATE OR REPLACE FUNCTION private.can_admin_project(_user_id TEXT, _project_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM projects p
    WHERE p.id = _project_id
    AND private.is_workspace_admin(_user_id, p.workspace_id)
  );
$$;

GRANT EXECUTE ON FUNCTION private.can_access_project(TEXT, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION private.can_admin_project(TEXT, UUID) TO authenticated;

-- ============================================================================
-- ATOMIC KEY ROTATION RPC
-- ============================================================================

CREATE OR REPLACE FUNCTION private.rotate_vault_key(
    _workspace_id UUID,
    _new_hash TEXT,
    _new_salt TEXT
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    -- Update vault with new hash and salt
    UPDATE workspace_vault
    SET password_hash = _new_hash,
        password_salt = _new_salt,
        updated_at = now()
    WHERE workspace_id = _workspace_id;

    -- Swap v2 columns to primary for all services in this workspace
    UPDATE project_services ps
    SET env_encrypted = COALESCE(ps.env_encrypted_v2, ps.env_encrypted),
        credentials_encrypted = COALESCE(ps.credentials_encrypted_v2, ps.credentials_encrypted),
        env_encrypted_v2 = NULL,
        credentials_encrypted_v2 = NULL,
        key_version = ps.key_version + 1,
        updated_at = now()
    FROM projects p
    WHERE ps.project_id = p.id
    AND p.workspace_id = _workspace_id
    AND (ps.env_encrypted_v2 IS NOT NULL OR ps.credentials_encrypted_v2 IS NOT NULL);
END;
$$;

GRANT EXECUTE ON FUNCTION private.rotate_vault_key(UUID, TEXT, TEXT) TO authenticated;

-- ============================================================================
-- RLS POLICIES — PROJECTS
-- ============================================================================

ALTER TABLE "projects" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view projects"
    ON "projects" FOR SELECT TO authenticated
    USING (
        "deleted_at" IS NULL
        AND (
            private.is_workspace_member((auth.jwt()->>'sub')::text, workspace_id)
            OR private.is_workspace_owner((auth.jwt()->>'sub')::text, workspace_id)
        )
    );

CREATE POLICY "Admins can create projects"
    ON "projects" FOR INSERT TO authenticated
    WITH CHECK (
        private.is_workspace_admin((auth.jwt()->>'sub')::text, workspace_id)
    );

CREATE POLICY "Admins can update projects"
    ON "projects" FOR UPDATE TO authenticated
    USING (
        private.is_workspace_admin((auth.jwt()->>'sub')::text, workspace_id)
    );

CREATE POLICY "Admins can delete projects"
    ON "projects" FOR DELETE TO authenticated
    USING (
        private.is_workspace_admin((auth.jwt()->>'sub')::text, workspace_id)
    );

-- ============================================================================
-- RLS POLICIES — PROJECT SERVICES
-- ============================================================================

ALTER TABLE "project_services" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view services"
    ON "project_services" FOR SELECT TO authenticated
    USING (
        "deleted_at" IS NULL
        AND private.can_access_project((auth.jwt()->>'sub')::text, project_id)
    );

CREATE POLICY "Admins can create services"
    ON "project_services" FOR INSERT TO authenticated
    WITH CHECK (
        private.can_admin_project((auth.jwt()->>'sub')::text, project_id)
    );

CREATE POLICY "Admins can update services"
    ON "project_services" FOR UPDATE TO authenticated
    USING (
        private.can_admin_project((auth.jwt()->>'sub')::text, project_id)
    );

CREATE POLICY "Admins can delete services"
    ON "project_services" FOR DELETE TO authenticated
    USING (
        private.can_admin_project((auth.jwt()->>'sub')::text, project_id)
    );

-- ============================================================================
-- RLS POLICIES — WORKSPACE VAULT (owner-only)
-- ============================================================================

ALTER TABLE "workspace_vault" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners can view vault"
    ON "workspace_vault" FOR SELECT TO authenticated
    USING (
        private.is_workspace_owner((auth.jwt()->>'sub')::text, workspace_id)
    );

CREATE POLICY "Owners can create vault"
    ON "workspace_vault" FOR INSERT TO authenticated
    WITH CHECK (
        private.is_workspace_owner((auth.jwt()->>'sub')::text, workspace_id)
    );

CREATE POLICY "Owners can update vault"
    ON "workspace_vault" FOR UPDATE TO authenticated
    USING (
        private.is_workspace_owner((auth.jwt()->>'sub')::text, workspace_id)
    );

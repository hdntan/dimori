-- Migration: Clean Foundation
-- Creates workspace infrastructure with RLS using JWT auth

-- Trigger function for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Workspace role enum
DO $$ BEGIN
    CREATE TYPE "workspace_role" AS ENUM ('OWNER', 'ADMIN', 'MEMBER');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Workspaces table
CREATE TABLE "workspaces" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "owner_id" TEXT NOT NULL DEFAULT (auth.jwt()->>'sub'),
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX "idx_workspaces_owner_id" ON "workspaces"("owner_id");

-- Workspace members table
CREATE TABLE "workspace_members" (
    "workspace_id" UUID NOT NULL REFERENCES "workspaces"("id") ON DELETE CASCADE,
    "user_id" TEXT NOT NULL DEFAULT (auth.jwt()->>'sub'),
    "role" "workspace_role" NOT NULL DEFAULT 'MEMBER',
    PRIMARY KEY ("workspace_id", "user_id")
);

CREATE INDEX "idx_workspace_members_workspace_id" ON "workspace_members"("workspace_id");
CREATE INDEX "idx_workspace_members_user_id" ON "workspace_members"("user_id");

-- Private schema for SECURITY DEFINER functions (avoids RLS circular refs)
CREATE SCHEMA IF NOT EXISTS "private";

CREATE OR REPLACE FUNCTION private.is_workspace_member(_user_id TEXT, _workspace_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM workspace_members
    WHERE workspace_id = _workspace_id AND user_id = _user_id
  );
$$;

CREATE OR REPLACE FUNCTION private.is_workspace_owner(_user_id TEXT, _workspace_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM workspaces
    WHERE id = _workspace_id AND owner_id = _user_id
  );
$$;

CREATE OR REPLACE FUNCTION private.is_workspace_admin(_user_id TEXT, _workspace_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM workspace_members
    WHERE workspace_id = _workspace_id
    AND user_id = _user_id
    AND role IN ('OWNER', 'ADMIN')
  )
  OR EXISTS (
    SELECT 1 FROM workspaces
    WHERE id = _workspace_id AND owner_id = _user_id
  );
$$;

GRANT EXECUTE ON FUNCTION private.is_workspace_member(TEXT, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_workspace_owner(TEXT, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_workspace_admin(TEXT, UUID) TO authenticated;

-- Enable RLS on workspaces
ALTER TABLE "workspaces" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their workspaces"
    ON "workspaces" FOR SELECT TO authenticated
    USING (
        private.is_workspace_owner((auth.jwt()->>'sub')::text, id)
        OR private.is_workspace_member((auth.jwt()->>'sub')::text, id)
    );

CREATE POLICY "Users can create workspaces"
    ON "workspaces" FOR INSERT TO authenticated
    WITH CHECK ((auth.jwt()->>'sub')::text = owner_id);

CREATE POLICY "Workspace owners can update"
    ON "workspaces" FOR UPDATE TO authenticated
    USING ((auth.jwt()->>'sub')::text = owner_id)
    WITH CHECK ((auth.jwt()->>'sub')::text = owner_id);

CREATE POLICY "Workspace owners can delete"
    ON "workspaces" FOR DELETE TO authenticated
    USING ((auth.jwt()->>'sub')::text = owner_id);

-- Enable RLS on workspace_members (uses SECURITY DEFINER to avoid circular ref)
ALTER TABLE "workspace_members" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view workspace members"
    ON "workspace_members" FOR SELECT TO authenticated
    USING (
        private.is_workspace_member((auth.jwt()->>'sub')::text, workspace_id)
        OR private.is_workspace_owner((auth.jwt()->>'sub')::text, workspace_id)
    );

CREATE POLICY "Admins can add members"
    ON "workspace_members" FOR INSERT TO authenticated
    WITH CHECK (
        private.is_workspace_admin((auth.jwt()->>'sub')::text, workspace_id)
    );

CREATE POLICY "Admins can update member roles"
    ON "workspace_members" FOR UPDATE TO authenticated
    USING (
        private.is_workspace_admin((auth.jwt()->>'sub')::text, workspace_id)
    );

CREATE POLICY "Admins can remove members"
    ON "workspace_members" FOR DELETE TO authenticated
    USING (
        private.is_workspace_admin((auth.jwt()->>'sub')::text, workspace_id)
    );

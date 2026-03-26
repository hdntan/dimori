-- Migration: Project Activity Log
-- Tracks who changed what and when

CREATE TABLE "project_activity" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "project_id" UUID NOT NULL REFERENCES "projects"("id") ON DELETE CASCADE,
    "user_id" TEXT NOT NULL DEFAULT (auth.jwt()->>'sub'),
    "action" TEXT NOT NULL,
    "target_type" TEXT,
    "target_id" UUID,
    "metadata" JSONB DEFAULT '{}'::jsonb,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX "idx_project_activity_project_id" ON "project_activity"("project_id");
CREATE INDEX "idx_project_activity_created_at" ON "project_activity"("created_at" DESC);

-- RLS: workspace members can view activity for their projects
ALTER TABLE "project_activity" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view activity"
    ON "project_activity" FOR SELECT TO authenticated
    USING (private.can_access_project((auth.jwt()->>'sub')::text, project_id));

CREATE POLICY "Members can create activity"
    ON "project_activity" FOR INSERT TO authenticated
    WITH CHECK (private.can_access_project((auth.jwt()->>'sub')::text, project_id));

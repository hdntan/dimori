-- Migration: Create auth users table
-- Custom username/password authentication (no Supabase Auth, no Clerk)

CREATE TABLE "users" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "username" TEXT UNIQUE NOT NULL,
    "password_hash" TEXT NOT NULL,
    "display_name" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "last_login_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT now(),
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX "idx_users_username" ON "users"("username");

-- Auto-update updated_at
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON "users"
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- RLS: users can read their own row, service role can do everything
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;

-- Users can view their own profile (password_hash is in the row but
-- the backend never returns it — RLS just controls row access)
CREATE POLICY "Users can view own profile"
    ON "users" FOR SELECT TO authenticated
    USING ((auth.jwt()->>'sub')::text = id::text);

-- Only service role can INSERT (register endpoint uses service role client)
-- No INSERT policy for authenticated — registration goes through backend

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
    ON "users" FOR UPDATE TO authenticated
    USING ((auth.jwt()->>'sub')::text = id::text)
    WITH CHECK ((auth.jwt()->>'sub')::text = id::text);

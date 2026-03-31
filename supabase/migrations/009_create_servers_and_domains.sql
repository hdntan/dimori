-- Server provider enum
CREATE TYPE public.server_provider AS ENUM ('HOSTINGER', 'AWS', 'GOOGLE_CLOUD', 'DIGITAL_OCEAN', 'LINODE', 'OTHER');

-- Server status enum
CREATE TYPE public.server_status AS ENUM ('ACTIVE', 'INACTIVE', 'MAINTENANCE');

-- SSL status enum
CREATE TYPE public.ssl_status AS ENUM ('ACTIVE', 'EXPIRED', 'NONE');

-- Servers table
CREATE TABLE IF NOT EXISTS public.servers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  ip_address TEXT NOT NULL,
  provider server_provider NOT NULL DEFAULT 'OTHER',
  ssh_user TEXT,
  ssh_port INTEGER DEFAULT 22,
  os TEXT,
  cpu TEXT,
  ram TEXT,
  disk TEXT,
  region TEXT,
  monthly_cost DECIMAL(10,2),
  expiry_date DATE,
  status server_status NOT NULL DEFAULT 'ACTIVE',
  notes TEXT,
  created_by UUID REFERENCES public.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_servers_workspace_id ON public.servers(workspace_id);

-- Domains table
CREATE TABLE IF NOT EXISTS public.domains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  domain_name TEXT NOT NULL,
  registrar TEXT,
  server_id UUID REFERENCES public.servers(id) ON DELETE SET NULL,
  ssl_status ssl_status NOT NULL DEFAULT 'NONE',
  expiry_date DATE,
  dns_provider TEXT,
  notes TEXT,
  created_by UUID REFERENCES public.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_domains_workspace_id ON public.domains(workspace_id);
CREATE INDEX idx_domains_server_id ON public.domains(server_id);

-- RLS for servers
ALTER TABLE public.servers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Workspace members can view servers"
  ON public.servers FOR SELECT
  TO authenticated
  USING (
    workspace_id IN (
      SELECT workspace_id FROM public.workspace_members
      WHERE user_id = (current_setting('request.jwt.claims', true)::json->>'sub')::uuid
    )
  );

CREATE POLICY "Service role manages servers"
  ON public.servers FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- RLS for domains
ALTER TABLE public.domains ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Workspace members can view domains"
  ON public.domains FOR SELECT
  TO authenticated
  USING (
    workspace_id IN (
      SELECT workspace_id FROM public.workspace_members
      WHERE user_id = (current_setting('request.jwt.claims', true)::json->>'sub')::uuid
    )
  );

CREATE POLICY "Service role manages domains"
  ON public.domains FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

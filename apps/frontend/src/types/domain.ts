export type SslStatus = 'ACTIVE' | 'EXPIRED' | 'NONE';

export interface Domain {
  id: string;
  workspace_id: string;
  domain_name: string;
  registrar: string | null;
  server_id: string | null;
  ssl_status: SslStatus;
  expiry_date: string | null;
  dns_provider: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  servers: { id: string; name: string; ip_address: string } | null;
}

export interface CreateDomainInput {
  domainName: string;
  registrar?: string;
  serverId?: string;
  sslStatus?: SslStatus;
  expiryDate?: string;
  dnsProvider?: string;
  notes?: string;
}

export interface UpdateDomainInput {
  domainName?: string;
  registrar?: string;
  serverId?: string | null;
  sslStatus?: SslStatus;
  expiryDate?: string;
  dnsProvider?: string;
  notes?: string;
}

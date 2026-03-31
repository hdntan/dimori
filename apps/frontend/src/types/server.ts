export type ServerProvider = 'HOSTINGER' | 'AWS' | 'GOOGLE_CLOUD' | 'DIGITAL_OCEAN' | 'LINODE' | 'OTHER';
export type ServerStatus = 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE';

export interface Server {
  id: string;
  workspace_id: string;
  name: string;
  ip_address: string;
  provider: ServerProvider;
  ssh_user: string | null;
  ssh_port: number;
  os: string | null;
  cpu: string | null;
  ram: string | null;
  disk: string | null;
  region: string | null;
  monthly_cost: number | null;
  expiry_date: string | null;
  status: ServerStatus;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateServerInput {
  name: string;
  ipAddress: string;
  provider: ServerProvider;
  sshUser?: string;
  sshPort?: number;
  os?: string;
  cpu?: string;
  ram?: string;
  disk?: string;
  region?: string;
  monthlyCost?: number;
  expiryDate?: string;
  status?: ServerStatus;
  notes?: string;
}

export interface UpdateServerInput {
  name?: string;
  ipAddress?: string;
  provider?: ServerProvider;
  sshUser?: string;
  sshPort?: number;
  os?: string;
  cpu?: string;
  ram?: string;
  disk?: string;
  region?: string;
  monthlyCost?: number;
  expiryDate?: string;
  status?: ServerStatus;
  notes?: string;
}

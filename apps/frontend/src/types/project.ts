import type {
  EncryptedPayload,
  ProjectStatusType,
  ServiceTypeValue,
  ServiceUrls,
} from '@dimori/shared-types';

export interface Project {
  id: string;
  workspace_id: string;
  name: string;
  description?: string;
  status: ProjectStatusType;
  start_date?: string | null;
  end_date?: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  servicesCount?: number;
}

export interface ProjectService {
  id: string;
  project_id: string;
  name: string;
  type: ServiceTypeValue;
  description?: string;
  server_info?: string;
  ssh_command?: string;
  tech_stack: string[];
  urls: ServiceUrls;
  env_encrypted: Record<string, EncryptedPayload>;
  credentials_encrypted: Record<string, EncryptedPayload>;
  sort_order: number;
  key_version: number;
  created_at: string;
  updated_at: string;
}

export interface VaultStatus {
  isConfigured: boolean;
  workspaceId: string;
}

export interface EnvVersion {
  id: string;
  service_id: string;
  environment: string;
  version_number: number;
  created_by: string;
  created_at: string;
}

export interface ActivityLogEntry {
  id: string;
  project_id: string;
  user_id: string;
  action: string;
  target_type?: string;
  target_id?: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

export interface CredentialEntry {
  service: string;
  username: string;
  password: string;
  url?: string;
}

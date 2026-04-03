/**
 * Shared types for Dimori monorepo
 * Infrastructure types shared between frontend and backend
 */

// API Response Wrappers
export interface ApiResponse<T> {
  data: T;
  message?: string;
  error?: string;
}

export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export interface BaseEntity {
  id: string | number;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================================================
// Auth Types
// ============================================================================

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  password: string;
  displayName?: string;
}

export interface AuthResponseData {
  accessToken: string;
  user: UserProfile;
}

export interface UserProfile {
  id: string;
  username: string;
  displayName?: string;
}

// ============================================================================
// Project Management Types
// ============================================================================

export const ProjectStatus = {
  ACTIVE: 'ACTIVE',
  ARCHIVED: 'ARCHIVED',
  ON_HOLD: 'ON_HOLD',
  COMPLETED: 'COMPLETED',
} as const;
export type ProjectStatusType = (typeof ProjectStatus)[keyof typeof ProjectStatus];

export const ServiceType = {
  BACKEND: 'BACKEND',
  FRONTEND: 'FRONTEND',
  WORKER: 'WORKER',
  DATABASE: 'DATABASE',
  CACHE: 'CACHE',
  QUEUE: 'QUEUE',
  GATEWAY: 'GATEWAY',
  OTHER: 'OTHER',
} as const;
export type ServiceTypeValue = (typeof ServiceType)[keyof typeof ServiceType];

export const Environment = {
  LOCAL: 'local',
  DEV: 'dev',
  PRODUCTION: 'production',
} as const;
export type EnvironmentType = (typeof Environment)[keyof typeof Environment];

export interface EncryptedPayload {
  ciphertext: string;
  iv: string;
  salt: string;
}

export interface ServiceUrls {
  local?: string;
  dev?: string;
  production?: string;
}

export type EncryptedEnvMap = Partial<Record<EnvironmentType, EncryptedPayload>>;

export interface VaultStatus {
  isConfigured: boolean;
  workspaceId: string;
}

export interface CredentialsPayload {
  logins: Array<{
    service: string;
    username: string;
    password: string;
    url?: string;
  }>;
}

// ============================================================================
// Time Tracking Types (shared between frontend and backend)
// ============================================================================

export interface TimeEntryBase {
  id: string;
  workspace_id: string;
  user_id: string;
  clock_in: string;
  clock_out: string | null;
  duration_minutes: number | null;
  clock_in_lat: number | null;
  clock_in_lng: number | null;
  clock_in_location_name: string | null;
  notes: string | null;
  created_at: string;
}

export interface ClockStatusBase {
  currentEntry: TimeEntryBase | null;
  todayMinutes: number;
}

export interface OfficeLocationBase {
  id: string;
  workspace_id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
  created_at: string;
}

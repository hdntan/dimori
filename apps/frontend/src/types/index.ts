/**
 * Common type definitions for the application
 */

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

export enum KindState {
  LOADING = 'loading',
  SUCCESSFUL = 'successful',
  ERROR = 'error',
}

export type State =
  | { kind: KindState.LOADING }
  | { kind: KindState.SUCCESSFUL; data: unknown }
  | { kind: KindState.ERROR; message: string };

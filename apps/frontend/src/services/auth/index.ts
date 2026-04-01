import type { ApiClient } from '@frontend/lib/api-client';

import * as authApi from './auth';

export function createAuthService(apiClient: ApiClient) {
  return {
    login: (data: { username: string; password: string }) => authApi.login(apiClient, data),
    register: (data: { username: string; password: string; displayName?: string }) =>
      authApi.register(apiClient, data),
    getProfile: () => authApi.getProfile(apiClient),
    updateProfile: (data: { displayName?: string }) => authApi.updateProfile(apiClient, data),
    changePassword: (data: { currentPassword: string; newPassword: string }) =>
      authApi.changePassword(apiClient, data),
    refreshSession: () => authApi.refreshSession(apiClient),
    logoutServer: () => authApi.logoutServer(apiClient),
  };
}

export type AuthService = ReturnType<typeof createAuthService>;

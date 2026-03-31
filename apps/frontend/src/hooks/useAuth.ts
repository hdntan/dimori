import { useMemo } from 'react';

import { createAuthService } from '@frontend/services/auth';
import { useAuthStore } from '@frontend/stores/auth';
import { useApiClient } from '@frontend/lib/api-client';

export function useAuth() {
  const apiClient = useApiClient();
  const { user, isAuthenticated, isLoading, setAuth, logout: storeLogout } = useAuthStore();

  const authService = useMemo(() => createAuthService(apiClient), [apiClient]);

  const login = async (username: string, password: string) => {
    const result = await authService.login({ username, password });
    if (result.error) throw result.error;
    const { accessToken, refreshToken, user: profile } = (result.data as any).data;
    setAuth(accessToken, refreshToken, profile);
    return profile;
  };

  const register = async (username: string, password: string, displayName?: string) => {
    const result = await authService.register({ username, password, displayName });
    if (result.error) throw result.error;
    const { accessToken, refreshToken, user: profile } = (result.data as any).data;
    setAuth(accessToken, refreshToken, profile);
    return profile;
  };

  const logout = async () => {
    try {
      await authService.logoutServer();
    } catch {
      // Best-effort — proceed with local cleanup even if server call fails
    }
    storeLogout();
    window.location.href = '/auth/login';
  };

  return { user, isAuthenticated, isLoading, login, register, logout };
}

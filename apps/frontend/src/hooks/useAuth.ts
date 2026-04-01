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
    // Backend sets HTTP-only cookies; we just store the user in memory
    const profile = (result.data as any).data.user;
    setAuth(profile);
    return profile;
  };

  const register = async (username: string, password: string, displayName?: string) => {
    const result = await authService.register({ username, password, displayName });
    if (result.error) throw result.error;
    const profile = (result.data as any).data.user;
    setAuth(profile);
    return profile;
  };

  const logout = async () => {
    try {
      await authService.logoutServer();
    } catch {
      // Best-effort — server clears cookies, proceed with local cleanup
    }
    storeLogout();
    // AuthGuard sees isAuthenticated=false and redirects to /auth/login automatically
    // No window.location.href — that causes a full page reload
  };

  return { user, isAuthenticated, isLoading, login, register, logout };
}

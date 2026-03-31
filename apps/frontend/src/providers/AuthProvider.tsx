import { useCallback, useEffect, useRef } from 'react';

import { useApiClient } from '@frontend/lib/api-client';
import { createAuthService } from '@frontend/services/auth';
import { useAuthStore } from '@frontend/stores/auth';
import { LoadingBanner } from '@frontend/components/LoadingBanner';

function getTokenExpiry(token: string): number | null {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.exp ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

type Props = {
  children: React.ReactNode;
};

export const AuthProvider = ({ children }: Props) => {
  const apiClient = useApiClient();
  const { isLoading, loadFromStorage, setAuth, setTokens, setLoading, logout } = useAuthStore();
  const expiryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleTokenRefresh = useCallback(
    (accessToken: string, refreshTokenValue: string) => {
      if (expiryTimerRef.current) clearTimeout(expiryTimerRef.current);

      const expiry = getTokenExpiry(accessToken);
      if (!expiry) return;

      // Refresh 60 seconds before expiry
      const delay = Math.max(expiry - Date.now() - 60_000, 0);

      expiryTimerRef.current = setTimeout(async () => {
        if (!refreshTokenValue) {
          logout();
          window.location.href = '/auth/login';
          return;
        }
        try {
          const authService = createAuthService(apiClient);
          const result = await authService.refreshToken({ refreshToken: refreshTokenValue });
          if (result.error) {
            logout();
            window.location.href = '/auth/login';
            return;
          }
          const { accessToken: newToken, refreshToken: newRefresh, user } =
            (result.data as any).data;
          setAuth(newToken, newRefresh, user);
          scheduleTokenRefresh(newToken, newRefresh);
        } catch {
          logout();
          window.location.href = '/auth/login';
        }
      }, delay);
    },
    [apiClient, logout, setAuth]
  );

  useEffect(() => {
    const { token, refreshToken } = loadFromStorage();

    if (!token) {
      setLoading(false);
      return;
    }

    // Check if token is already expired
    const expiry = getTokenExpiry(token);
    const isExpired = expiry !== null && expiry < Date.now();

    if (isExpired && refreshToken) {
      // Token expired — try refresh immediately
      const authService = createAuthService(apiClient);
      authService
        .refreshToken({ refreshToken })
        .then((refreshResult) => {
          if (refreshResult.error) {
            logout();
            return;
          }
          const { accessToken: newToken, refreshToken: newRefresh, user } =
            (refreshResult.data as any).data;
          setAuth(newToken, newRefresh, user);
          scheduleTokenRefresh(newToken, newRefresh);
        })
        .catch(() => {
          logout();
        });
      return;
    }

    if (isExpired) {
      logout();
      return;
    }

    // Token still valid — validate by fetching profile
    const authService = createAuthService(apiClient);
    authService
      .getProfile()
      .then((result) => {
        if (result.error) {
          if (refreshToken) {
            return authService.refreshToken({ refreshToken }).then((refreshResult) => {
              if (refreshResult.error) {
                logout();
                return;
              }
              const { accessToken: newToken, refreshToken: newRefresh, user } =
                (refreshResult.data as any).data;
              setAuth(newToken, newRefresh, user);
              scheduleTokenRefresh(newToken, newRefresh);
            });
          }
          logout();
          return;
        }
        const user = (result.data as any).data;
        setAuth(token, refreshToken ?? '', user);
        scheduleTokenRefresh(token, refreshToken ?? '');
      })
      .catch(() => {
        logout();
      });

    return () => {
      if (expiryTimerRef.current) clearTimeout(expiryTimerRef.current);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading) {
    return <LoadingBanner />;
  }

  return <>{children}</>;
};

import { useEffect } from 'react';

import { useApiClient } from '@frontend/lib/api-client';
import { createAuthService } from '@frontend/services/auth';
import { useAuthStore } from '@frontend/stores/auth';
import { LoadingBanner } from '@frontend/components/LoadingBanner';

type Props = {
  children: React.ReactNode;
};

export const AuthProvider = ({ children }: Props) => {
  const apiClient = useApiClient();
  const { isLoading, setAuth, setLoading, logout } = useAuthStore();

  useEffect(() => {
    // Check if we have a valid session by calling /auth/profile.
    // The browser sends the access_token cookie automatically.
    // If expired, the ApiClient 401 interceptor will try /auth/refresh.
    const authService = createAuthService(apiClient);
    authService
      .getProfile()
      .then((result) => {
        if (result.error) {
          // No valid session — not logged in
          setLoading(false);
          return;
        }
        const user = (result.data as any).data;
        setAuth(user);
      })
      .catch(() => {
        setLoading(false);
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading) {
    return <LoadingBanner />;
  }

  return <>{children}</>;
};

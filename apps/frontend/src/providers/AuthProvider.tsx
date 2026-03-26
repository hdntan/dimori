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
  const { isLoading, loadFromStorage, setAuth, setLoading, logout } = useAuthStore();

  useEffect(() => {
    const token = loadFromStorage();

    if (!token) {
      setLoading(false);
      return;
    }

    // Validate token by fetching profile
    const authService = createAuthService(apiClient);
    authService
      .getProfile()
      .then((result) => {
        if (result.error) {
          logout();
          return;
        }
        const user = (result.data as any).data;
        setAuth(token, user);
      })
      .catch(() => {
        logout();
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading) {
    return <LoadingBanner />;
  }

  return <>{children}</>;
};

import { Navigate, Outlet } from 'react-router';

import { useAuthStore } from '@frontend/stores/auth';

export const AuthGuard = () => {
  const { isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) return null;

  if (!isAuthenticated) {
    return <Navigate to="/auth/login" replace />;
  }

  return <Outlet />;
};

import { Navigate, Outlet } from 'react-router';

import { useAuthStore } from '@frontend/stores/auth';

export const GuestGuard = () => {
  const { isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) return null;

  if (isAuthenticated) {
    return <Navigate to="/dashboard/projects" replace />;
  }

  return <Outlet />;
};

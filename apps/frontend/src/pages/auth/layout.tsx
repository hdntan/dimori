import { Outlet } from 'react-router';

import { Logo } from '@frontend/components/Logo';

export const AuthLayout = () => {
  return (
    <div className="bg-background flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md space-y-8">
        <div className="flex justify-center">
          <Logo size={32} />
        </div>
        <Outlet />
      </div>
    </div>
  );
};

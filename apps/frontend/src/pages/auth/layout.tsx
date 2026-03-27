import { Outlet } from 'react-router';

export const AuthLayout = () => {
  return (
    <div className="bg-background flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md space-y-8">
        <div className="flex justify-center">
          <span className="font-display text-2xl font-bold tracking-tight text-primary">Dimori</span>
        </div>
        <Outlet />
      </div>
    </div>
  );
};

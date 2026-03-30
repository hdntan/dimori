import { HelmetProvider } from 'react-helmet-async';
import { Outlet } from 'react-router';

import { ToastContainer } from '@frontend/components/Toast';
import { AuthProvider } from '@frontend/providers/AuthProvider';
import { LocaleProvider } from '@frontend/providers/LocaleProvider';
import { QueryProvider } from '@frontend/providers/QueryProvider';
import { ThemeProvider } from '@frontend/providers/ThemeProvider';

export const Providers = () => (
  <HelmetProvider>
    <LocaleProvider>
      <QueryProvider>
        <AuthProvider>
          <ThemeProvider>
            <Outlet />
            <ToastContainer />
          </ThemeProvider>
        </AuthProvider>
      </QueryProvider>
    </LocaleProvider>
  </HelmetProvider>
);

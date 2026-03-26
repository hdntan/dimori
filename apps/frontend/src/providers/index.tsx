import { HelmetProvider } from 'react-helmet-async';
import { Outlet } from 'react-router';

import { LocaleProvider } from '@frontend/providers/LocaleProvider';
import { QueryProvider } from '@frontend/providers/QueryProvider';
import { ThemeProvider } from '@frontend/providers/ThemeProvider';

export const Providers = () => (
  <HelmetProvider>
    <LocaleProvider>
      <QueryProvider>
        <ThemeProvider>
          <Outlet />
        </ThemeProvider>
      </QueryProvider>
    </LocaleProvider>
  </HelmetProvider>
);

import { createBrowserRouter, createRoutesFromElements, Navigate, Route } from 'react-router';

import { AuthLayout } from '@frontend/pages/auth/layout';
import { LoginPage } from '@frontend/pages/auth/login/page';
import { DashboardLayout } from '@frontend/pages/dashboard/layout';
import { ProjectsPage } from '@frontend/pages/dashboard/projects/page';
import { ProjectDetailPage } from '@frontend/pages/dashboard/projects/detail/page';
import { ServersPage } from '@frontend/pages/dashboard/servers/page';
import { DomainsPage } from '@frontend/pages/dashboard/domains/page';
import { TimesheetPage } from '@frontend/pages/dashboard/timesheet/page';
import { TeamPage } from '@frontend/pages/dashboard/team/page';
import { ActivityPage } from '@frontend/pages/dashboard/activity/page';
import { SearchPage } from '@frontend/pages/dashboard/search/page';
import { SettingsPage } from '@frontend/pages/dashboard/settings/page';
import { DashboardHomePage } from '@frontend/pages/dashboard/home/page';
import { ErrorPage } from '@frontend/pages/error/page';
import { HomeLayout } from '@frontend/pages/home/layout';
import { HomePage } from '@frontend/pages/home/page';
import { Providers } from '@frontend/providers';
import { AuthGuard } from '@frontend/router/guards/AuthGuard';
import { GuestGuard } from '@frontend/router/guards/GuestGuard';

export const routes = createRoutesFromElements(
  <Route element={<Providers />}>
    <Route errorElement={<ErrorPage />}>
      <Route element={<HomeLayout />}>
        <Route path="/" element={<HomePage />} />
      </Route>

      <Route path="auth">
        <Route element={<AuthLayout />}>
          <Route element={<GuestGuard />}>
            <Route path="login" element={<LoginPage />} />
          </Route>
        </Route>
        <Route index element={<Navigate replace to="/auth/login" />} />
      </Route>

      <Route path="dashboard">
        <Route element={<AuthGuard />}>
          <Route element={<DashboardLayout />}>
            <Route index element={<DashboardHomePage />} />
            <Route path="search" element={<SearchPage />} />
            <Route path="projects" element={<ProjectsPage />} />
            <Route path="servers" element={<ServersPage />} />
            <Route path="domains" element={<DomainsPage />} />
            <Route path="timesheet" element={<TimesheetPage />} />
            <Route path="team" element={<TeamPage />} />
            <Route path="activity" element={<ActivityPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          {/* Project detail — no DashboardLayout for full-width */}
          <Route path="projects/:id" element={<ProjectDetailPage />} />
        </Route>
      </Route>
    </Route>
  </Route>
);

export const router = createBrowserRouter(routes);

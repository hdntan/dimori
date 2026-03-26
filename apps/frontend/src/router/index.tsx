import { createBrowserRouter, createRoutesFromElements, Route } from 'react-router';

import { ErrorPage } from '@frontend/pages/error/page';
import { HomeLayout } from '@frontend/pages/home/layout';
import { HomePage } from '@frontend/pages/home/page';
import { Providers } from '@frontend/providers';

export const routes = createRoutesFromElements(
  <Route element={<Providers />}>
    <Route errorElement={<ErrorPage />}>
      <Route element={<HomeLayout />}>
        <Route path="/" element={<HomePage />} />
      </Route>
    </Route>
  </Route>
);

export const router = createBrowserRouter(routes);

import { Link } from 'react-router';

import { Copyright } from '@frontend/components/Copyright';
import { Separator } from '@frontend/components/Separator';
import { ThemeSwitch } from '@frontend/components/ThemeSwitch';

export const Footer = () => (
  <footer>
    <Separator />

    <div className="container grid py-12 sm:grid-cols-3 lg:grid-cols-4">
      <div className="flex flex-col gap-y-2">
        <span className="font-display text-base font-bold tracking-tight">Dimori</span>

        <p className="prose prose-sm dark:prose-invert leading-relaxed opacity-60">
          {`A developer tool for managing projects, services, and environment configurations in one place.`}
        </p>

        <Copyright className="mt-6" />
      </div>

      <div className="relative col-start-4 flex flex-col items-end justify-end">
        <div className="mb-14 space-y-6 text-right">
          <Link
            to="/meta/privacy-policy"
            className="block text-sm font-medium"
          >{`Privacy Policy`}</Link>
        </div>

        <div className="absolute bottom-0 right-0 lg:space-x-2">
          <ThemeSwitch className="size-8" />
        </div>
      </div>
    </div>
  </footer>
);

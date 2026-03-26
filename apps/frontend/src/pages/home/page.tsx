import { useLingui } from '@lingui/react';
import { Helmet } from 'react-helmet-async';

import { SEO } from '@frontend/components/SEO';

import { HeroSection } from './sections/Hero';

export const HomePage = () => {
  const { i18n } = useLingui();

  return (
    <main className="relative isolate">
      <Helmet prioritizeSeoTags>
        <html lang={i18n.locale} />
      </Helmet>

      <SEO description="Manage your outsourcing projects, services, and credentials in one place." />

      <HeroSection />
    </main>
  );
};

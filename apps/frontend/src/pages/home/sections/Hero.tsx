import { t } from '@lingui/macro';
import { ArrowRightIcon } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { Link } from 'react-router';

import { Badge } from '@frontend/components/Badge';
import { Button } from '@frontend/components/Button';

export const HeroCTA = () => {
  return (
    <Button asChild size="lg">
      <Link to="/dashboard">{t`Get Started`}</Link>
    </Button>
  );
};

export const Decoration = {
  Grid: () => (
    <svg
      aria-hidden="true"
      className="stroke-foreground/10 absolute inset-0 -z-10 size-full opacity-60 [mask-image:radial-gradient(100%_100%_at_top_right,white,transparent)] dark:opacity-40"
    >
      <defs>
        <pattern
          id="hero-grid-pattern"
          width={200}
          height={200}
          x="50%"
          y={-1}
          patternUnits="userSpaceOnUse"
        >
          <path d="M.5 200V.5H200" fill="none" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" strokeWidth={0} fill="url(#hero-grid-pattern)" />
    </svg>
  ),
  Gradient: () => (
    <div
      aria-hidden="true"
      className="absolute left-[calc(50%-4rem)] top-10 -z-10 transform-gpu blur-3xl sm:left-[calc(50%-18rem)] lg:left-48 lg:top-[calc(50%-30rem)] xl:left-[calc(50%-24rem)]"
    >
      <div
        className="aspect-[1108/632] h-96 w-[69.25rem] bg-gradient-to-r from-[#2563eb] to-[#60a5fa] opacity-20 dark:opacity-10"
        style={{
          clipPath:
            'polygon(73.6% 51.7%, 91.7% 11.8%, 100% 46.4%, 97.4% 82.2%, 92.5% 84.9%, 75.7% 64%, 55.3% 47.5%, 46.5% 49.4%, 45% 62.9%, 50.3% 87.2%, 21.3% 64.1%, 0.1% 100%, 5.4% 51.1%, 21.4% 63.9%, 58.9% 0.2%, 73.6% 51.7%)',
        }}
      />
    </div>
  ),
} as const;

export const HeroSection = () => (
  <section id="hero" className="relative">
    <Decoration.Grid />
    <Decoration.Gradient />

    <div className="mx-auto max-w-7xl px-4 sm:px-6 md:pt-[72px] lg:flex lg:h-screen lg:items-center lg:px-12">
      <motion.div
        className="mx-auto mt-16 sm:mt-24 md:mt-32 max-w-3xl shrink-0 lg:mx-0 lg:mt-0 lg:max-w-xl lg:pt-8"
        viewport={{ once: true }}
        initial={{ opacity: 0, x: -100 }}
        whileInView={{ opacity: 1, x: 0 }}
      >
        <div className="hidden items-center gap-x-4 sm:flex">
          <Badge>{t`Internal Tool`}</Badge>
        </div>

        <div className="mt-10 space-y-2">
          <h6 className="font-display text-base font-bold tracking-wide text-primary">{t`Dimori`}</h6>
          <h1 className="font-display text-3xl font-black tracking-tight sm:text-4xl md:text-6xl">
            {t`Project Management for Outsourcing Teams`}
          </h1>
        </div>

        <p className="prose prose-base dark:prose-invert mt-4 sm:mt-6 text-base sm:text-lg leading-7 sm:leading-8">
          {t`Manage all your project services, credentials, SSH commands, and environment variables in one secure dashboard. Encrypted vault keeps your secrets safe.`}
        </p>

        <div className="mt-10 flex items-center gap-x-8">
          <HeroCTA />
        </div>
      </motion.div>
    </div>
  </section>
);

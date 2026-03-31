import { t } from '@lingui/macro';
import { ArrowSquareOutIcon } from '@phosphor-icons/react';
import { motion } from 'framer-motion';

import type { ProjectService } from '@frontend/types/project';

import { CredentialsViewer } from './CredentialsViewer';
import { EnvViewer } from './EnvViewer';
import { VaultGate } from './VaultGate';

type Props = {
  service: ProjectService;
  projectId: string;
  environment: string;
};

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

const fadeIn = {
  hidden: { opacity: 0, y: 6 },
  show: { opacity: 1, y: 0, transition: { duration: 0.22, ease: 'easeOut' as const } },
};

export const EnvironmentTab = ({ service, projectId, environment }: Props) => {
  const url = (service.urls as Record<string, string>)?.[environment];

  return (
    <motion.div
      key={environment}
      className="space-y-6 pt-4"
      variants={stagger}
      initial="hidden"
      animate="show"
    >
      <motion.div variants={fadeIn}>
        {url ? (
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">{t`URL:`}</span>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              {url}
            </a>
            <ArrowSquareOutIcon size={14} className="text-muted-foreground" />
          </div>
        ) : (
          <p className="text-muted-foreground text-sm">
            {t`No URL configured for this environment.`}
          </p>
        )}
      </motion.div>

      <motion.div variants={fadeIn}>
        <h3 className="mb-2 text-sm font-medium">{t`.env`}</h3>
        <VaultGate>
          <EnvViewer service={service} projectId={projectId} environment={environment} />
        </VaultGate>
      </motion.div>

      <motion.div variants={fadeIn}>
        <h3 className="mb-2 text-sm font-medium">{t`Credentials`}</h3>
        <VaultGate>
          <CredentialsViewer service={service} projectId={projectId} environment={environment} />
        </VaultGate>
      </motion.div>
    </motion.div>
  );
};

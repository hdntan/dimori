import { t } from '@lingui/macro';
import { ArrowSquareOutIcon } from '@phosphor-icons/react';

import { Button } from '@frontend/components/Button';
import type { ProjectService } from '@frontend/types/project';

import { VaultGate } from './VaultGate';
import { EnvViewer } from './EnvViewer';
import { CredentialsViewer } from './CredentialsViewer';

type Props = {
  service: ProjectService;
  projectId: string;
  environment: string;
};

export const EnvironmentTab = ({ service, projectId, environment }: Props) => {
  const url = (service.urls as Record<string, string>)?.[environment];

  return (
    <div className="space-y-6 pt-4">
      {/* URL */}
      {url && (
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
      )}
      {!url && (
        <p className="text-muted-foreground text-sm">{t`No URL configured for this environment.`}</p>
      )}

      {/* .env section */}
      <div>
        <h3 className="mb-2 text-sm font-medium">{t`.env`}</h3>
        <VaultGate>
          <EnvViewer service={service} projectId={projectId} environment={environment} />
        </VaultGate>
      </div>

      {/* Credentials section */}
      <div>
        <h3 className="mb-2 text-sm font-medium">{t`Credentials`}</h3>
        <VaultGate>
          <CredentialsViewer service={service} projectId={projectId} environment={environment} />
        </VaultGate>
      </div>
    </div>
  );
};

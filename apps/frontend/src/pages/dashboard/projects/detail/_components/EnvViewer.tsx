import { useEffect, useState } from 'react';

import { t } from '@lingui/macro';
import { CopyIcon, PencilSimpleIcon } from '@phosphor-icons/react';

import { Button } from '@frontend/components/Button';
import { useProjectService } from '@frontend/hooks/useProjectService';
import { useVaultStore } from '@frontend/stores/vault';
import type { ProjectService } from '@frontend/types/project';

import { EnvEditorDialog } from '../_dialog/EnvEditorDialog';

type Props = {
  service: ProjectService;
  projectId: string;
  environment: string;
};

export const EnvViewer = ({ service, projectId, environment }: Props) => {
  const pmService = useProjectService();
  const superPassword = useVaultStore((s) => s.superPassword);
  const [content, setContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showEditor, setShowEditor] = useState(false);

  const hasEncryptedEnv = !!(service.env_encrypted as Record<string, any>)?.[environment]
    ?.ciphertext;

  const loadContent = () => {
    if (!hasEncryptedEnv || !superPassword) {
      setContent(null);
      return;
    }

    setLoading(true);
    setError('');
    pmService
      .decryptSecret(projectId, service.id, { field: 'env', environment, superPassword })
      .then((result) => {
        if (result.error) {
          setError(result.error.message);
        } else {
          setContent((result.data as any)?.data?.content || null);
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadContent();
  }, [service.id, environment, superPassword, hasEncryptedEnv]); // eslint-disable-line

  if (!hasEncryptedEnv && !showEditor) {
    return (
      <>
        <div className="border-border rounded-lg border border-dashed p-6 text-center">
          <p className="text-muted-foreground text-sm">{t`No .env configured`}</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => setShowEditor(true)}>
            {t`Add .env`}
          </Button>
        </div>
        <EnvEditorDialog
          open={showEditor}
          onOpenChange={(open) => {
            setShowEditor(open);
            if (!open) loadContent();
          }}
          projectId={projectId}
          serviceId={service.id}
          environment={environment}
          currentContent=""
        />
      </>
    );
  }

  if (loading) {
    return (
      <div className="border-border space-y-2 rounded-lg border p-4">
        <div className="bg-muted h-3 w-full animate-pulse rounded" />
        <div className="bg-muted h-3 w-3/4 animate-pulse rounded" />
        <div className="bg-muted h-3 w-1/2 animate-pulse rounded" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="border-destructive/30 bg-destructive/5 text-destructive rounded-lg border p-4 text-sm">
        {t`Decryption failed: ${error}`}
      </div>
    );
  }

  return (
    <>
      <div className="group relative">
        <div className="absolute right-2 top-2 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => content && navigator.clipboard.writeText(content)}
          >
            <CopyIcon size={14} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => setShowEditor(true)}
          >
            <PencilSimpleIcon size={14} />
          </Button>
        </div>
        <pre className="border-border bg-muted/30 max-h-[300px] overflow-auto rounded-lg border p-4 font-mono text-xs leading-relaxed">
          {content || t`Empty`}
        </pre>
      </div>
      <EnvEditorDialog
        open={showEditor}
        onOpenChange={(open) => {
          setShowEditor(open);
          if (!open) loadContent();
        }}
        projectId={projectId}
        serviceId={service.id}
        environment={environment}
        currentContent={content}
      />
    </>
  );
};

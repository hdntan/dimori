import { useEffect, useState } from 'react';

import { t } from '@lingui/macro';
import { CopyIcon, EyeIcon, EyeSlashIcon } from '@phosphor-icons/react';

import { Button } from '@frontend/components/Button';
import { useProjectService } from '@frontend/hooks/useProjectService';
import { useVaultStore } from '@frontend/stores/vault';
import type { CredentialEntry, ProjectService } from '@frontend/types/project';

import { AddCredentialDialog } from '../_dialog/AddCredentialDialog';

type Props = {
  service: ProjectService;
  projectId: string;
  environment: string;
};

export const CredentialsViewer = ({ service, projectId, environment }: Props) => {
  const pmService = useProjectService();
  const superPassword = useVaultStore((s) => s.superPassword);
  const [credentials, setCredentials] = useState<CredentialEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [revealedRows, setRevealedRows] = useState<Set<number>>(new Set());
  const [showAdd, setShowAdd] = useState(false);

  const hasEncryptedCreds = !!(service.credentials_encrypted as Record<string, any>)?.[environment]?.ciphertext;

  useEffect(() => {
    if (!hasEncryptedCreds || !superPassword) {
      setCredentials([]);
      return;
    }

    setLoading(true);
    pmService
      .decryptSecret(projectId, service.id, { field: 'credentials', environment, superPassword })
      .then((result) => {
        if (!result.error) {
          const raw = (result.data as any)?.data?.content;
          try {
            const parsed = JSON.parse(raw || '{}');
            setCredentials(parsed.logins || []);
          } catch {
            setCredentials([]);
          }
        }
      })
      .finally(() => setLoading(false));
  }, [service.id, environment, superPassword, hasEncryptedCreds]); // eslint-disable-line

  const toggleReveal = (index: number) => {
    setRevealedRows((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  if (!hasEncryptedCreds) {
    return (
      <>
        <div className="rounded-lg border border-dashed border-border p-6 text-center">
          <p className="text-sm text-muted-foreground">{t`No credentials`}</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => setShowAdd(true)}>
            {t`Add Credential`}
          </Button>
        </div>
        <AddCredentialDialog
          open={showAdd}
          onOpenChange={setShowAdd}
          projectId={projectId}
          serviceId={service.id}
          environment={environment}
          existingCredentials={credentials}
        />
      </>
    );
  }

  if (loading) {
    return (
      <div className="space-y-2">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-10 animate-pulse rounded bg-muted" />
        ))}
      </div>
    );
  }

  if (credentials.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border p-6 text-center">
        <p className="text-sm text-muted-foreground">{t`No credentials`}</p>
      </div>
    );
  }

  return (
    <>
    <div className="overflow-hidden rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/30">
            <th className="px-3 py-2 text-left font-medium">{t`Service`}</th>
            <th className="px-3 py-2 text-left font-medium">{t`Username`}</th>
            <th className="px-3 py-2 text-left font-medium">{t`Password`}</th>
            <th className="px-3 py-2 w-10" />
          </tr>
        </thead>
        <tbody>
          {credentials.map((cred, i) => (
            <tr key={i} className="border-b border-border last:border-0">
              <td className="px-3 py-2">{cred.service}</td>
              <td className="px-3 py-2 font-mono text-xs">
                {cred.username}
                <Button
                  variant="ghost"
                  size="icon"
                  className="ml-1 h-6 w-6"
                  onClick={() => navigator.clipboard.writeText(cred.username)}
                >
                  <CopyIcon size={12} />
                </Button>
              </td>
              <td className="px-3 py-2 font-mono text-xs">
                {revealedRows.has(i) ? cred.password : '••••••••'}
                <Button
                  variant="ghost"
                  size="icon"
                  className="ml-1 h-6 w-6"
                  onClick={() => toggleReveal(i)}
                >
                  {revealedRows.has(i) ? <EyeSlashIcon size={12} /> : <EyeIcon size={12} />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => navigator.clipboard.writeText(cred.password)}
                >
                  <CopyIcon size={12} />
                </Button>
              </td>
              <td className="px-3 py-2">
                {cred.url && (
                  <a href={cred.url} target="_blank" rel="noopener noreferrer" className="text-primary text-xs hover:underline">
                    {t`Open`}
                  </a>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <Button variant="outline" size="sm" className="mt-2" onClick={() => setShowAdd(true)}>
      {t`Add Credential`}
    </Button>
    <AddCredentialDialog
      open={showAdd}
      onOpenChange={setShowAdd}
      projectId={projectId}
      serviceId={service.id}
      environment={environment}
      existingCredentials={credentials}
    />
    </>
  );
};

import { useEffect, useState } from 'react';

import { t } from '@lingui/macro';
import { CopyIcon, Eye, EyeSlash, Key, PlusIcon } from '@phosphor-icons/react';

import { Button } from '@frontend/components/Button';
import { useProjectService } from '@frontend/hooks/useProjectService';
import { useToastStore } from '@frontend/stores/toast';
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
  const addToast = useToastStore((s) => s.addToast);
  const [credentials, setCredentials] = useState<CredentialEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [revealedRows, setRevealedRows] = useState<Set<number>>(new Set());
  const [showAdd, setShowAdd] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const hasEncryptedCreds = !!(service.credentials_encrypted as Record<string, any>)?.[environment]
    ?.ciphertext;

  const loadCredentials = () => {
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
  };

  useEffect(() => {
    loadCredentials();
  }, [service.id, environment, superPassword, hasEncryptedCreds, refreshKey]); // eslint-disable-line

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
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="group flex w-full items-center gap-3 rounded-lg border border-dashed border-border/20 px-3 py-2.5 text-left transition-all hover:border-primary/30 hover:bg-primary/[0.03]"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-muted/30 transition-colors group-hover:bg-primary/10">
            <Key size={14} weight="duotone" className="text-muted-foreground/40 transition-colors group-hover:text-primary" />
          </div>
          <span className="text-muted-foreground/50 text-[11px] transition-colors group-hover:text-muted-foreground">{t`Add login credentials`}</span>
          <PlusIcon size={10} className="text-muted-foreground/20 ml-auto shrink-0 transition-colors group-hover:text-primary" />
        </button>
        <AddCredentialDialog
          open={showAdd}
          onOpenChange={(open) => {
            setShowAdd(open);
            if (!open) setRefreshKey((k) => k + 1);
          }}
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
          <div key={i} className="bg-muted h-10 animate-pulse rounded" />
        ))}
      </div>
    );
  }

  if (credentials.length === 0) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-dashed border-border/30 bg-muted/5 px-4 py-3">
        <Key size={16} weight="duotone" className="text-muted-foreground/30 shrink-0" />
        <span className="text-muted-foreground/40 text-[11px]">{t`No credentials`}</span>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-2">
        {credentials.map((cred, i) => (
          <div key={i} className="group rounded-xl border border-white/[0.06] bg-slate-950 p-3 dark:bg-slate-900/50">
            {/* Service name + URL */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white/80">{cred.service}</span>
              {cred.url && (
                <a href={cred.url} target="_blank" rel="noopener noreferrer" className="text-primary text-[10px] hover:underline">
                  {t`Open`}
                </a>
              )}
            </div>
            {/* Username row */}
            <div className="mt-2 flex items-center gap-2">
              <span className="w-12 shrink-0 text-[10px] text-white/30">{t`User`}</span>
              <code className="flex-1 truncate font-mono text-xs text-sky-400/80">{cred.username}</code>
              <Button
                variant="ghost"
                size="icon"
                className="h-5 w-5 text-white/20 opacity-0 transition-opacity hover:text-white/60 group-hover:opacity-100"
                onClick={() => { navigator.clipboard.writeText(cred.username); addToast(t`Username copied`); }}
              >
                <CopyIcon size={10} />
              </Button>
            </div>
            {/* Password row */}
            <div className="mt-1 flex items-center gap-2">
              <span className="w-12 shrink-0 text-[10px] text-white/30">{t`Pass`}</span>
              <code className="flex-1 truncate font-mono text-xs text-emerald-400/70">
                {revealedRows.has(i) ? cred.password : '••••••••'}
              </code>
              <Button
                variant="ghost"
                size="icon"
                className="h-5 w-5 text-white/20 opacity-0 transition-opacity hover:text-white/60 group-hover:opacity-100"
                onClick={() => toggleReveal(i)}
              >
                {revealedRows.has(i) ? <EyeSlash size={10} /> : <Eye size={10} />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-5 w-5 text-white/20 opacity-0 transition-opacity hover:text-white/60 group-hover:opacity-100"
                onClick={() => { navigator.clipboard.writeText(cred.password); addToast(t`Password copied`); }}
              >
                <CopyIcon size={10} />
              </Button>
            </div>
          </div>
        ))}
      </div>
      <Button variant="ghost" size="sm" className="mt-2 h-7 gap-1 text-xs text-muted-foreground hover:text-foreground" onClick={() => setShowAdd(true)}>
        <PlusIcon size={10} />
        {t`Add`}
      </Button>
      <AddCredentialDialog
        open={showAdd}
        onOpenChange={(open) => {
          setShowAdd(open);
          if (!open) setRefreshKey((k) => k + 1);
        }}
        projectId={projectId}
        serviceId={service.id}
        environment={environment}
        existingCredentials={credentials}
      />
    </>
  );
};

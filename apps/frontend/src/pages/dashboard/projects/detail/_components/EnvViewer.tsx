import { useEffect, useMemo, useState } from 'react';

import { t } from '@lingui/macro';
import { CheckIcon, CopyIcon, PencilSimpleIcon, FileTextIcon, PlusIcon } from '@phosphor-icons/react';

import { Button } from '@frontend/components/Button';
import { useProjectService } from '@frontend/hooks/useProjectService';
import { useToastStore } from '@frontend/stores/toast';
import { useVaultStore } from '@frontend/stores/vault';
import type { ProjectService } from '@frontend/types/project';

import { EnvEditorDialog } from '../_dialog/EnvEditorDialog';

const EnvLine = ({ line, index }: { line: string; index: number }) => {
  const trimmed = line.trim();

  // Empty line
  if (!trimmed) {
    return <div className="h-4" />;
  }

  // Comment
  if (trimmed.startsWith('#')) {
    return (
      <div className="flex">
        <span className="mr-3 inline-block w-5 select-none text-right text-[10px] text-white/20">
          {index + 1}
        </span>
        <span className="italic text-white/30">{line}</span>
      </div>
    );
  }

  // KEY=VALUE
  const eqIndex = line.indexOf('=');
  if (eqIndex > 0) {
    const key = line.substring(0, eqIndex);
    const value = line.substring(eqIndex + 1);
    return (
      <div className="flex">
        <span className="mr-3 inline-block w-5 select-none text-right text-[10px] text-white/20">
          {index + 1}
        </span>
        <span className="font-medium text-sky-400">{key}</span>
        <span className="text-white/30">=</span>
        <span className="break-all text-emerald-400/80">{value}</span>
      </div>
    );
  }

  // Fallback
  return (
    <div className="flex">
      <span className="mr-3 inline-block w-5 select-none text-right text-[10px] text-white/20">
        {index + 1}
      </span>
      <span className="text-white/70">{line}</span>
    </div>
  );
};

type Props = {
  service: ProjectService;
  projectId: string;
  environment: string;
};

export const EnvViewer = ({ service, projectId, environment }: Props) => {
  const pmService = useProjectService();
  const superPassword = useVaultStore((s) => s.superPassword);
  const addToast = useToastStore((s) => s.addToast);
  const [content, setContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showEditor, setShowEditor] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [copied, setCopied] = useState(false);
  const lines = useMemo(() => (content || '').split('\n'), [content]);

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
  }, [service.id, environment, superPassword, hasEncryptedEnv, refreshKey]); // eslint-disable-line

  if (!hasEncryptedEnv && !showEditor) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowEditor(true)}
          className="group flex w-full items-center gap-3 rounded-lg border border-dashed border-border/20 px-3 py-2.5 text-left transition-all hover:border-primary/30 hover:bg-primary/[0.03]"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-muted/30 transition-colors group-hover:bg-primary/10">
            <FileTextIcon size={14} className="text-muted-foreground/40 transition-colors group-hover:text-primary" />
          </div>
          <span className="text-muted-foreground/50 text-[11px] transition-colors group-hover:text-muted-foreground">{t`Add environment variables`}</span>
          <PlusIcon size={10} className="text-muted-foreground/20 ml-auto shrink-0 transition-colors group-hover:text-primary" />
        </button>
        <EnvEditorDialog
          open={showEditor}
          onOpenChange={(open) => {
            setShowEditor(open);
            if (!open) setRefreshKey((k) => k + 1);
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
      <div className="overflow-hidden rounded-lg border border-border bg-slate-950 p-4">
        <div className="space-y-2.5">
          <div className="h-3 w-3/4 animate-pulse rounded bg-white/10" />
          <div className="h-3 w-full animate-pulse rounded bg-white/10" />
          <div className="h-3 w-1/2 animate-pulse rounded bg-white/10" />
          <div className="h-3 w-2/3 animate-pulse rounded bg-white/10" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="border-error/30 bg-error/5 text-error rounded-lg border p-4 text-sm">
        {t`Decryption failed: ${error}`}
      </div>
    );
  }

  const handleCopy = () => {
    if (content) {
      navigator.clipboard.writeText(content);
      setCopied(true);
      addToast(t`Copied to clipboard`);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <>
      <div className="group relative overflow-hidden rounded-xl border border-white/[0.06] bg-slate-950 dark:bg-slate-900/50">
        {/* Toolbar */}
        <div className="flex items-center justify-between border-b border-white/[0.06] bg-white/[0.03] px-3 py-1.5">
          <div className="flex items-center gap-2">
            <div className="flex gap-1">
              <span className="h-2 w-2 rounded-full bg-white/10" />
              <span className="h-2 w-2 rounded-full bg-white/10" />
              <span className="h-2 w-2 rounded-full bg-white/10" />
            </div>
            <span className="text-[10px] font-medium text-white/30">.env · {lines.filter(l => l.trim() && !l.trim().startsWith('#')).length} vars</span>
          </div>
          <div className="flex gap-0.5">
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 text-white/40 hover:bg-white/10 hover:text-white/80"
              onClick={handleCopy}
            >
              {copied ? <CheckIcon size={12} /> : <CopyIcon size={12} />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 text-white/40 hover:bg-white/10 hover:text-white/80"
              onClick={() => setShowEditor(true)}
            >
              <PencilSimpleIcon size={12} />
            </Button>
          </div>
        </div>

        {/* Code area */}
        <div className="scrollbar-subtle max-h-[280px] overflow-auto p-3 font-mono text-xs leading-5 text-white/90">
          {lines.length === 0 || (lines.length === 1 && !lines[0]) ? (
            <span className="text-white/30 italic">{t`Empty`}</span>
          ) : (
            lines.map((line, i) => <EnvLine key={i} line={line} index={i} />)
          )}
        </div>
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

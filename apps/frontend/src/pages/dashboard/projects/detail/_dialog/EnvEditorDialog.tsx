import { useEffect, useMemo, useState } from 'react';

import { t } from '@lingui/macro';
import { FileText, LockKey, ShieldCheck, WarningCircle } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';
import { useQueryClient } from '@tanstack/react-query';

import { Button } from '@frontend/components/Button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@frontend/components/Dialog';
import { useProjectService } from '@frontend/hooks/useProjectService';
import { serviceQueryKeys } from '@frontend/hooks/useProjectServices';
import { cn } from '@frontend/lib/utils';
import { useToastStore } from '@frontend/stores/toast';
import { useVaultStore } from '@frontend/stores/vault';

const envColors: Record<string, { dot: string; label: string }> = {
  local: { dot: 'bg-slate-400', label: 'Local' },
  dev: { dot: 'bg-amber-400', label: 'Dev' },
  production: { dot: 'bg-emerald-400', label: 'Production' },
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  serviceId: string;
  environment: string;
  currentContent?: string | null;
};

export const EnvEditorDialog = ({
  open,
  onOpenChange,
  projectId,
  serviceId,
  environment,
  currentContent,
}: Props) => {
  const [content, setContent] = useState(currentContent || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const pmService = useProjectService();
  const queryClient = useQueryClient();
  const superPassword = useVaultStore((s) => s.superPassword);
  const addToast = useToastStore((s) => s.addToast);

  useEffect(() => {
    if (open) {
      setContent(currentContent || '');
      setError('');
    }
  }, [open, currentContent]);

  const lineCount = useMemo(() => content.split('\n').length, [content]);
  const varCount = useMemo(
    () => content.split('\n').filter((l) => l.trim() && !l.trim().startsWith('#') && l.includes('=')).length,
    [content]
  );
  const envConfig = envColors[environment] || envColors.local;

  const handleSave = async () => {
    if (!superPassword) {
      setError(t`Vault must be unlocked to save`);
      return;
    }

    setSaving(true);
    setError('');

    try {
      const result = await pmService.encryptSecret(projectId, serviceId, {
        field: 'env',
        environment,
        content,
        superPassword,
      });

      if (result.error) {
        setError(result.error.message);
      } else {
        await queryClient.invalidateQueries({ queryKey: serviceQueryKeys.list(projectId) });
        addToast(t`Environment saved and encrypted`);
        onOpenChange(false);
      }
    } catch (err: any) {
      setError(err?.message || t`Failed to save`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-2xl gap-0 overflow-hidden p-0">
        {/* Header */}
        <DialogHeader className="px-5 pt-5 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-muted/60">
              <FileText size={18} weight="duotone" className="text-muted-foreground" />
            </div>
            <div>
              <DialogTitle className="flex items-center gap-2">
                <span>{t`.env`}</span>
                <span className="flex items-center gap-1.5 rounded-full bg-muted/50 px-2 py-0.5 text-xs font-normal text-muted-foreground">
                  <span className={cn('h-1.5 w-1.5 rounded-full', envConfig.dot)} />
                  {envConfig.label}
                </span>
              </DialogTitle>
              <p className="text-muted-foreground/60 mt-0.5 text-xs">
                {t`Encrypted with AES-256-GCM before saving`}
              </p>
            </div>
          </div>
        </DialogHeader>

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mx-5 flex items-center gap-2 rounded-lg bg-error/10 px-3 py-2 text-xs text-error"
            >
              <WarningCircle size={14} weight="fill" />
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Code editor area */}
        <div className="mx-5 mt-3 overflow-hidden rounded-xl border border-white/[0.06] bg-slate-950">
          {/* Toolbar */}
          <div className="flex items-center justify-between border-b border-white/[0.06] bg-white/[0.03] px-3 py-1.5">
            <div className="flex items-center gap-2">
              <div className="flex gap-1">
                <span className="h-2 w-2 rounded-full bg-white/10" />
                <span className="h-2 w-2 rounded-full bg-white/10" />
                <span className="h-2 w-2 rounded-full bg-white/10" />
              </div>
              <span className="text-[10px] text-white/30">
                .env.{environment} · {varCount} vars · {lineCount} lines
              </span>
            </div>
            <div className="flex items-center gap-1 text-[10px] text-white/20">
              <LockKey size={10} />
              <span>AES-256</span>
            </div>
          </div>

          {/* Editor */}
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={16}
            className="scrollbar-subtle w-full resize-none bg-transparent px-4 py-3 font-mono text-xs leading-6 text-white/90 placeholder:text-white/20 focus:outline-none"
            placeholder={`# ${environment} environment variables\nDATABASE_URL=postgresql://...\nAPI_KEY=sk_...\nSECRET=...`}
            autoFocus
            spellCheck={false}
          />
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-border/30 bg-muted/5 px-5 py-3 mt-3">
          <div className="flex items-center gap-1.5 text-muted-foreground/40">
            <ShieldCheck size={12} weight="duotone" />
            <span className="text-[10px]">{t`End-to-end encrypted`}</span>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
              {t`Cancel`}
            </Button>
            <Button size="sm" onClick={handleSave} disabled={saving} className="gap-1.5">
              <LockKey size={12} />
              {saving ? t`Encrypting...` : t`Save & Encrypt`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

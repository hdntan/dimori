import { useEffect, useState } from 'react';

import { t } from '@lingui/macro';
import { GlobeSimple, WarningCircle } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';

import { Button } from '@frontend/components/Button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@frontend/components/Dialog';
import { useUpdateService } from '@frontend/hooks/useProjectServices';
import { cn } from '@frontend/lib/utils';
import { useToastStore } from '@frontend/stores/toast';

const ENVIRONMENTS = ['local', 'dev', 'production'] as const;
const envConfig: Record<string, { label: string; dot: string; placeholder: string }> = {
  local: { label: 'Local', dot: 'bg-slate-400', placeholder: 'http://localhost:3000' },
  dev: { label: 'Dev', dot: 'bg-amber-400', placeholder: 'https://dev.example.com' },
  production: { label: 'Production', dot: 'bg-emerald-400', placeholder: 'https://example.com' },
};

const inputClass =
  'border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 font-mono text-sm focus-visible:outline-none focus-visible:ring-2 transition-colors';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  serviceId: string;
  currentUrls: Record<string, string>;
};

export const EditUrlsDialog = ({
  open,
  onOpenChange,
  projectId,
  serviceId,
  currentUrls,
}: Props) => {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const updateService = useUpdateService();
  const addToast = useToastStore((s) => s.addToast);

  useEffect(() => {
    if (open) {
      setUrls({ ...currentUrls });
      setError('');
    }
  }, [open, currentUrls]);

  const handleSave = async () => {
    setError('');
    try {
      await updateService.mutateAsync({ projectId, serviceId, urls });
      addToast(t`URLs updated`);
      onOpenChange(false);
    } catch (err: any) {
      setError(err?.message || t`Failed to save URLs`);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md gap-0 overflow-hidden p-0">
        {/* Header */}
        <DialogHeader className="px-5 pt-5 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-muted/60">
              <GlobeSimple size={18} weight="duotone" className="text-muted-foreground" />
            </div>
            <div>
              <DialogTitle>{t`Edit URLs`}</DialogTitle>
              <p className="text-muted-foreground/60 mt-0.5 text-xs">{t`Set the URL for each environment`}</p>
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

        {/* URL inputs */}
        <div className="space-y-3 px-5 py-4">
          {ENVIRONMENTS.map((env) => {
            const config = envConfig[env];
            return (
              <div key={env} className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <span className={cn('h-1.5 w-1.5 rounded-full', config.dot)} />
                  {config.label}
                </label>
                <input
                  type="url"
                  value={urls[env] || ''}
                  onChange={(e) => setUrls((prev) => ({ ...prev, [env]: e.target.value }))}
                  className={inputClass}
                  placeholder={config.placeholder}
                />
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 border-t border-border/30 bg-muted/5 px-5 py-3">
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
            {t`Cancel`}
          </Button>
          <Button size="sm" onClick={handleSave} disabled={updateService.isPending}>
            {updateService.isPending ? t`Saving...` : t`Save URLs`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

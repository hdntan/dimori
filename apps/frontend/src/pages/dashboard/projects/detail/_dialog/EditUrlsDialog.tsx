import { useEffect, useState } from 'react';

import { t } from '@lingui/macro';

import { Button } from '@frontend/components/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@frontend/components/Dialog';
import { useUpdateService } from '@frontend/hooks/useProjectServices';

const ENVIRONMENTS = ['local', 'dev', 'production'] as const;
const ENV_LABELS: Record<string, string> = {
  local: 'Local',
  dev: 'Dev',
  production: 'Production',
};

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

  useEffect(() => {
    if (open) {
      setUrls({ ...currentUrls });
      setError('');
    }
  }, [open, currentUrls]);

  const handleSave = async () => {
    setError('');
    try {
      await updateService.mutateAsync({
        projectId,
        serviceId,
        urls,
      });
      onOpenChange(false);
    } catch (err: any) {
      setError(err?.message || t`Failed to save URLs`);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t`Edit URLs`}</DialogTitle>
          <DialogDescription>{t`Set the URL for each environment.`}</DialogDescription>
        </DialogHeader>

        {error && (
          <div className="bg-error/10 text-error rounded-md px-4 py-3 text-sm">{error}</div>
        )}

        <div className="space-y-4">
          {ENVIRONMENTS.map((env) => (
            <div key={env} className="space-y-1.5">
              <label className="text-sm font-medium">{ENV_LABELS[env]}</label>
              <input
                type="url"
                value={urls[env] || ''}
                onChange={(e) => setUrls((prev) => ({ ...prev, [env]: e.target.value }))}
                className="border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 font-mono text-sm focus-visible:outline-none focus-visible:ring-2"
                placeholder={`https://...`}
              />
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t`Cancel`}
          </Button>
          <Button onClick={handleSave} disabled={updateService.isPending}>
            {updateService.isPending ? t`Saving...` : t`Save`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

import { useEffect, useState } from 'react';

import { t } from '@lingui/macro';

import { useQueryClient } from '@tanstack/react-query';

import { Button } from '@frontend/components/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@frontend/components/Dialog';
import { useProjectService } from '@frontend/hooks/useProjectService';
import { serviceQueryKeys } from '@frontend/hooks/useProjectServices';
import { useVaultStore } from '@frontend/stores/vault';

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

  // Sync content when dialog opens or currentContent changes
  useEffect(() => {
    if (open) {
      setContent(currentContent || '');
    }
  }, [open, currentContent]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const pmService = useProjectService();
  const queryClient = useQueryClient();
  const superPassword = useVaultStore((s) => s.superPassword);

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
      <DialogContent className="max-h-[85vh] max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t`.env — ${environment}`}</DialogTitle>
          <DialogDescription>{t`Edit environment variables. They will be encrypted before saving.`}</DialogDescription>
        </DialogHeader>

        {error && (
          <div className="bg-error/10 text-error rounded-md px-4 py-3 text-sm">
            {error}
          </div>
        )}

        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={15}
          className="border-border bg-muted/30 ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary w-full rounded-md border px-4 py-3 font-mono text-xs leading-relaxed focus-visible:outline-none focus-visible:ring-2"
          placeholder={`# ${environment} environment\nDATABASE_URL=\nAPI_KEY=\nSECRET=`}
          autoFocus
        />

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t`Cancel`}</Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? t`Encrypting...` : t`Save & Encrypt`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

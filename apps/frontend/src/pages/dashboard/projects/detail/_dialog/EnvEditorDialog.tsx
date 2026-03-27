import { useEffect, useState } from 'react';

import { t } from '@lingui/macro';

import { Button } from '@frontend/components/Button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@frontend/components/Dialog';
import { useProjectService } from '@frontend/hooks/useProjectService';
import { useVaultStore } from '@frontend/stores/vault';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  serviceId: string;
  environment: string;
  currentContent?: string | null;
};

export const EnvEditorDialog = ({ open, onOpenChange, projectId, serviceId, environment, currentContent }: Props) => {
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
      <DialogContent className="max-w-2xl max-h-[85vh]">
        <DialogHeader>
          <DialogTitle>{t`.env — ${environment}`}</DialogTitle>
          <DialogDescription>{t`Edit environment variables. They will be encrypted before saving.`}</DialogDescription>
        </DialogHeader>

        {error && (
          <div className="rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</div>
        )}

        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={15}
          className="w-full rounded-md border border-input bg-muted/30 px-4 py-3 font-mono text-xs leading-relaxed ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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

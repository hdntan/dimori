import { useState } from 'react';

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
  existingCredentials: Array<{ service: string; username: string; password: string; url?: string }>;
};

export const AddCredentialDialog = ({
  open,
  onOpenChange,
  projectId,
  serviceId,
  environment,
  existingCredentials,
}: Props) => {
  const [serviceName, setServiceName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [url, setUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const pmService = useProjectService();
  const queryClient = useQueryClient();
  const superPassword = useVaultStore((s) => s.superPassword);

  const handleSave = async () => {
    if (!superPassword) {
      setError(t`Vault must be unlocked`);
      return;
    }

    setSaving(true);
    setError('');

    try {
      const updatedLogins = [
        ...existingCredentials,
        { service: serviceName, username, password, ...(url && { url }) },
      ];

      const content = JSON.stringify({ logins: updatedLogins });

      const result = await pmService.encryptSecret(projectId, serviceId, {
        field: 'credentials',
        environment,
        content,
        superPassword,
      });

      if (result.error) {
        setError(result.error.message);
      } else {
        await queryClient.invalidateQueries({ queryKey: serviceQueryKeys.list(projectId) });
        setServiceName('');
        setUsername('');
        setPassword('');
        setUrl('');
        onOpenChange(false);
      }
    } catch (err: any) {
      setError(err?.message || t`Failed to save`);
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'flex h-10 w-full rounded-md border border-border bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t`Add Credential`}</DialogTitle>
          <DialogDescription>{t`Add login credentials for this environment.`}</DialogDescription>
        </DialogHeader>

        {error && (
          <div className="bg-error/10 text-error rounded-md px-4 py-3 text-sm">
            {error}
          </div>
        )}

        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">{t`Service Name`}</label>
            <input
              type="text"
              value={serviceName}
              onChange={(e) => setServiceName(e.target.value)}
              className={inputClass}
              placeholder={t`e.g., AWS Console`}
              autoFocus
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t`Username`}</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className={inputClass}
              placeholder={t`e.g., admin@company.com`}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">{t`Password`}</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
              placeholder={t`Enter password`}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">
              {t`URL`} <span className="text-muted-foreground">({t`optional`})</span>
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className={inputClass}
              placeholder={t`e.g., https://console.aws.amazon.com`}
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t`Cancel`}</Button>
          <Button
            onClick={handleSave}
            disabled={!serviceName.trim() || !username.trim() || !password.trim() || saving}
          >
            {saving ? t`Saving...` : t`Add Credential`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

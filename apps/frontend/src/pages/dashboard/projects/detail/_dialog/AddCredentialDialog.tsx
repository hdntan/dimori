import { useState } from 'react';

import { t } from '@lingui/macro';
import { Eye, EyeSlash, Key, LockKey, ShieldCheck, WarningCircle } from '@phosphor-icons/react';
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
  existingCredentials: Array<{ service: string; username: string; password: string; url?: string }>;
};

const inputClass =
  'border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 transition-colors';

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
  const [showPassword, setShowPassword] = useState(false);
  const [url, setUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const pmService = useProjectService();
  const queryClient = useQueryClient();
  const superPassword = useVaultStore((s) => s.superPassword);
  const addToast = useToastStore((s) => s.addToast);
  const envConfig = envColors[environment] || envColors.local;

  const canSave = serviceName.trim() && username.trim() && password.trim() && !saving;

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
        addToast(t`Credential added and encrypted`);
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md gap-0 overflow-hidden p-0">
        {/* Header */}
        <DialogHeader className="px-5 pt-5 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-muted/60">
              <Key size={18} weight="duotone" className="text-muted-foreground" />
            </div>
            <div>
              <DialogTitle className="flex items-center gap-2">
                <span>{t`Add Credential`}</span>
                <span className="flex items-center gap-1.5 rounded-full bg-muted/50 px-2 py-0.5 text-xs font-normal text-muted-foreground">
                  <span className={cn('h-1.5 w-1.5 rounded-full', envConfig.dot)} />
                  {envConfig.label}
                </span>
              </DialogTitle>
              <p className="text-muted-foreground/60 mt-0.5 text-xs">
                {t`Login credentials will be encrypted before saving`}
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

        {/* Form */}
        <div className="space-y-3 px-5 py-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">{t`Service Name`}</label>
            <input
              type="text"
              value={serviceName}
              onChange={(e) => setServiceName(e.target.value)}
              className={inputClass}
              placeholder={t`e.g., AWS Console, Supabase, Vercel`}
              autoFocus
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">{t`Username`}</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={inputClass}
                placeholder={t`admin@company.com`}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">{t`Password`}</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={cn(inputClass, 'pr-9')}
                  placeholder={t`Enter password`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-muted-foreground hover:text-foreground absolute right-3 top-1/2 -translate-y-1/2 transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeSlash size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              {t`URL`} <span className="text-muted-foreground/40">({t`optional`})</span>
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className={inputClass}
              placeholder={t`https://console.aws.amazon.com`}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-border/30 bg-muted/5 px-5 py-3">
          <div className="flex items-center gap-1.5 text-muted-foreground/40">
            <ShieldCheck size={12} weight="duotone" />
            <span className="text-[10px]">{t`End-to-end encrypted`}</span>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
              {t`Cancel`}
            </Button>
            <Button size="sm" onClick={handleSave} disabled={!canSave} className="gap-1.5">
              <LockKey size={12} />
              {saving ? t`Encrypting...` : t`Save & Encrypt`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

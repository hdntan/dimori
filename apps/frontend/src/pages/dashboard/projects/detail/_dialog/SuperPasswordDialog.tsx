import { useState } from 'react';

import { t } from '@lingui/macro';
import { LockSimpleIcon } from '@phosphor-icons/react';
import { motion } from 'framer-motion';

import { Button } from '@frontend/components/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@frontend/components/Dialog';
import { useVerifyVault, useSetupVault } from '@frontend/hooks/useVault';
import { useAuthStore } from '@frontend/stores/auth';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'setup' | 'verify';
};

export const SuperPasswordDialog = ({ open, onOpenChange, mode }: Props) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const verifyVault = useVerifyVault();
  const setupVault = useSetupVault();
  const workspaceId = useAuthStore((s) => s.user?.workspaceId) || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'setup' && password !== confirmPassword) {
      setError(t`Passwords do not match`);
      return;
    }

    if (password.length < 8) {
      setError(t`Password must be at least 8 characters`);
      return;
    }

    try {
      if (mode === 'setup') {
        await setupVault.mutateAsync({ workspaceId, superPassword: password });
      } else {
        await verifyVault.mutateAsync({ workspaceId, superPassword: password });
      }
      setPassword('');
      setConfirmPassword('');
      onOpenChange(false);
    } catch (err: any) {
      setError(err?.message || t`Incorrect password`);
    }
  };

  const isPending = verifyVault.isPending || setupVault.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <LockSimpleIcon size={20} weight="duotone" />
            {mode === 'setup' ? t`Set Up Vault` : t`Unlock Vault`}
          </DialogTitle>
          <DialogDescription>
            {mode === 'setup'
              ? t`Create a super password to encrypt your secrets.`
              : t`Enter the super password to view encrypted data.`}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <motion.div
              className="bg-destructive/10 text-destructive rounded-md px-4 py-3 text-sm"
              initial={{ x: 0 }}
              animate={{ x: [0, -10, 10, -10, 10, 0] }}
              transition={{ duration: 0.4 }}
            >
              {error}
            </motion.div>
          )}

          <div className="space-y-2">
            <label
              htmlFor="super-password"
              className="text-sm font-medium"
            >{t`Super Password`}</label>
            <input
              id="super-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
              autoComplete="off"
              required
              className="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2"
              placeholder={mode === 'setup' ? t`At least 8 characters` : t`Enter super password`}
            />
          </div>

          {mode === 'setup' && (
            <div className="space-y-2">
              <label
                htmlFor="confirm-password"
                className="text-sm font-medium"
              >{t`Confirm Password`}</label>
              <input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="off"
                required
                className="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2"
                placeholder={t`Repeat password`}
              />
            </div>
          )}

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t`Cancel`}
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending
                ? mode === 'setup'
                  ? t`Setting up...`
                  : t`Verifying...`
                : mode === 'setup'
                  ? t`Set Up Vault`
                  : t`Unlock`}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

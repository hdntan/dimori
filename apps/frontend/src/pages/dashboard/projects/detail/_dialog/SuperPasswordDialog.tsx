import { useState } from 'react';

import { t } from '@lingui/macro';
import { Eye, EyeSlash, LockSimple, ShieldCheck, WarningCircle } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';

import { Button } from '@frontend/components/Button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@frontend/components/Dialog';
import { useVerifyVault, useSetupVault } from '@frontend/hooks/useVault';
import { cn } from '@frontend/lib/utils';
import { useAuthStore } from '@frontend/stores/auth';
import { useToastStore } from '@frontend/stores/toast';

const inputClass =
  'border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 transition-colors';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'setup' | 'verify';
};

export const SuperPasswordDialog = ({ open, onOpenChange, mode }: Props) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const verifyVault = useVerifyVault();
  const setupVault = useSetupVault();
  const workspaceId = useAuthStore((s) => s.user?.workspaceId) || '';
  const addToast = useToastStore((s) => s.addToast);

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
        addToast(t`Vault configured successfully`);
      } else {
        await verifyVault.mutateAsync({ workspaceId, superPassword: password });
        addToast(t`Vault unlocked`);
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
      <DialogContent className="max-w-sm gap-0 overflow-hidden p-0">
        {/* Header */}
        <DialogHeader className="px-5 pt-5 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10">
              <LockSimple size={20} weight="duotone" className="text-primary" />
            </div>
            <div>
              <DialogTitle>
                {mode === 'setup' ? t`Set Up Vault` : t`Unlock Vault`}
              </DialogTitle>
              <p className="text-muted-foreground/60 mt-0.5 text-xs">
                {mode === 'setup'
                  ? t`Create a super password to encrypt your secrets`
                  : t`Enter the super password to decrypt data`}
              </p>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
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
              <label htmlFor="super-password" className="text-xs font-medium text-muted-foreground">
                {t`Super Password`}
              </label>
              <div className="relative">
                <input
                  id="super-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoFocus
                  autoComplete="off"
                  required
                  className={cn(inputClass, 'pr-9')}
                  placeholder={mode === 'setup' ? t`At least 8 characters` : t`Enter super password`}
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

            {mode === 'setup' && (
              <div className="space-y-1.5">
                <label htmlFor="confirm-password" className="text-xs font-medium text-muted-foreground">
                  {t`Confirm Password`}
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="off"
                  required
                  className={inputClass}
                  placeholder={t`Repeat password`}
                />
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between border-t border-border/30 bg-muted/5 px-5 py-3">
            <div className="flex items-center gap-1.5 text-muted-foreground/40">
              <ShieldCheck size={12} weight="duotone" />
              <span className="text-[10px]">{t`AES-256-GCM`}</span>
            </div>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
                {t`Cancel`}
              </Button>
              <Button type="submit" size="sm" disabled={isPending} className="gap-1.5">
                <LockSimple size={12} />
                {isPending
                  ? mode === 'setup' ? t`Setting up...` : t`Unlocking...`
                  : mode === 'setup' ? t`Set Up Vault` : t`Unlock`}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

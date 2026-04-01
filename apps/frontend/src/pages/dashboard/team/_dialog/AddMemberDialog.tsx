import { useState } from 'react';

import { t } from '@lingui/macro';
import { CheckCircle, Eye, EyeSlash, UserPlus, XCircle } from '@phosphor-icons/react';

import { Button } from '@frontend/components/Button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@frontend/components/Dialog';
import { useCreateMember } from '@frontend/hooks/useWorkspace';
import { PASSWORD_RULES, getPasswordStrength, isPasswordValid } from '@frontend/lib/password-validation';
import { cn } from '@frontend/lib/utils';
import { useToastStore } from '@frontend/stores/toast';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
};

const inputClass =
  'border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 transition-colors';

export const AddMemberDialog = ({ open, onOpenChange, workspaceId }: Props) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState('MEMBER');
  const createMember = useCreateMember();
  const addToast = useToastStore((s) => s.addToast);

  const canSubmit = username.trim() && isPasswordValid(password) && !createMember.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createMember.mutateAsync({
        workspaceId,
        username,
        password,
        displayName: displayName || undefined,
        role,
      });
      addToast(t`Member "${username}" created`);
      setUsername('');
      setPassword('');
      setDisplayName('');
      setRole('MEMBER');
      onOpenChange(false);
    } catch {
      addToast(t`Failed to create member`, 'error');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md gap-0 overflow-hidden p-0">
        {/* Header */}
        <DialogHeader className="px-5 pt-5 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
              <UserPlus size={18} weight="duotone" className="text-primary" />
            </div>
            <div>
              <DialogTitle>{t`Add Member`}</DialogTitle>
              <p className="text-muted-foreground/60 mt-0.5 text-xs">{t`Create a new account for your workspace`}</p>
            </div>
          </div>
        </DialogHeader>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="space-y-3 px-5 py-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">{t`Username`}</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  autoFocus
                  className={inputClass}
                  placeholder={t`john.doe`}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">{t`Display Name`}</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className={inputClass}
                  placeholder={t`John Doe`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">{t`Password`}</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
                    className={cn(inputClass, 'pr-9')}
                    placeholder={t`Strong password`}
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
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">{t`Role`}</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className={inputClass}
                >
                  <option value="MEMBER">{t`Member`}</option>
                  <option value="ADMIN">{t`Admin`}</option>
                </select>
              </div>
            </div>

            {/* Password strength indicator */}
            {password.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex gap-1">
                  {Array.from({ length: PASSWORD_RULES.length }).map((_, i) => (
                    <div
                      key={i}
                      className={cn(
                        'h-1 flex-1 rounded-full transition-colors',
                        i < getPasswordStrength(password)
                          ? getPasswordStrength(password) <= 2
                            ? 'bg-error'
                            : getPasswordStrength(password) <= 4
                              ? 'bg-amber-400'
                              : 'bg-emerald-400'
                          : 'bg-muted'
                      )}
                    />
                  ))}
                </div>
                <div className="space-y-0.5">
                  {PASSWORD_RULES.map((rule) => {
                    const passed = rule.test(password);
                    return (
                      <div
                        key={rule.label}
                        className={cn(
                          'flex items-center gap-1.5 text-xs transition-colors',
                          passed ? 'text-emerald-400' : 'text-muted-foreground/50'
                        )}
                      >
                        {passed ? <CheckCircle size={12} weight="fill" /> : <XCircle size={12} />}
                        {rule.label}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between border-t border-border/30 bg-muted/5 px-5 py-3">
            <p className="text-muted-foreground/40 text-[10px]">
              {canSubmit ? t`Ready to create` : t`Fill in username and password`}
            </p>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
                {t`Cancel`}
              </Button>
              <Button type="submit" size="sm" disabled={!canSubmit} className="gap-1.5">
                <UserPlus size={12} />
                {createMember.isPending ? t`Adding...` : t`Add Member`}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

import { useState } from 'react';

import { t } from '@lingui/macro';
import { Eye, EyeSlash } from '@phosphor-icons/react';

import { Badge } from '@frontend/components/Badge';
import { Button } from '@frontend/components/Button';
import { PageTransition } from '@frontend/components/PageTransition';
import { useApiClient } from '@frontend/lib/api-client';
import { useAuthStore } from '@frontend/stores/auth';
import { useToastStore } from '@frontend/stores/toast';

const inputClass =
  'border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2';

const roleVariant = (role: string) => {
  switch (role) {
    case 'OWNER': return 'primary';
    case 'ADMIN': return 'warning';
    default: return 'secondary';
  }
};

export const AccountPage = () => {
  const apiClient = useApiClient();
  const addToast = useToastStore((s) => s.addToast);
  const { user } = useAuthStore();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isValid =
    currentPassword.length > 0 &&
    newPassword.length >= 8 &&
    confirmPassword === newPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || isSubmitting) return;

    setIsSubmitting(true);

    try {
      const response = await apiClient.post('/auth/change-password', {
        currentPassword,
        newPassword,
      });

      if (response.error) {
        addToast(response.error.message || t`Failed to change password`, 'error');
      } else {
        addToast(t`Password changed successfully`);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch {
      addToast(t`An unexpected error occurred`, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PageTransition>
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">{t`Account`}</h1>

      {/* User info */}
      <div className="border-border mt-6 flex items-center gap-4 rounded-lg border p-5">
        <div className="bg-primary/10 text-primary flex h-12 w-12 items-center justify-center rounded-full text-lg font-bold">
          {(user?.displayName || user?.username || '?')[0].toUpperCase()}
        </div>
        <div className="flex-1">
          <p className="font-semibold">{user?.displayName || user?.username}</p>
          <p className="text-muted-foreground text-sm">@{user?.username}</p>
        </div>
        {user?.workspaceRole && (
          <Badge variant={roleVariant(user.workspaceRole) as any}>
            {user.workspaceRole}
          </Badge>
        )}
      </div>

      <div className="border-border mt-4 rounded-lg border p-6">
        <h2 className="text-lg font-semibold">{t`Change Password`}</h2>
        <p className="text-muted-foreground mt-1 text-sm">{t`Must be at least 8 characters.`}</p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="space-y-2">
            <label htmlFor="current-password" className="text-sm font-medium">
              {t`Current Password`}
            </label>
            <div className="relative">
              <input
                id="current-password"
                type={showCurrent ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                className={inputClass + ' pr-10'}
                placeholder={t`Enter current password`}
              />
              <button type="button" onClick={() => setShowCurrent(!showCurrent)} className="text-muted-foreground hover:text-foreground absolute right-3 top-1/2 -translate-y-1/2 transition-colors" tabIndex={-1}>
                {showCurrent ? <EyeSlash size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="new-password" className="text-sm font-medium">
              {t`New Password`}
            </label>
            <div className="relative">
              <input
                id="new-password"
                type={showNew ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={8}
                className={inputClass + ' pr-10'}
                placeholder={t`Min. 8 characters`}
              />
              <button type="button" onClick={() => setShowNew(!showNew)} className="text-muted-foreground hover:text-foreground absolute right-3 top-1/2 -translate-y-1/2 transition-colors" tabIndex={-1}>
                {showNew ? <EyeSlash size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="confirm-password" className="text-sm font-medium">
              {t`Confirm New Password`}
            </label>
            <div className="relative">
              <input
                id="confirm-password"
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className={inputClass + ' pr-10'}
                placeholder={t`Re-enter new password`}
              />
              <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="text-muted-foreground hover:text-foreground absolute right-3 top-1/2 -translate-y-1/2 transition-colors" tabIndex={-1}>
                {showConfirm ? <EyeSlash size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {confirmPassword.length > 0 && confirmPassword !== newPassword && (
              <p className="text-error text-xs">{t`Passwords do not match.`}</p>
            )}
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={!isValid || isSubmitting}>
              {isSubmitting ? t`Changing...` : t`Change Password`}
            </Button>
          </div>
        </form>
      </div>
    </div>
    </PageTransition>
  );
};

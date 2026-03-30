import { useState } from 'react';

import { t } from '@lingui/macro';
import { CheckCircle, WarningCircle } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';

import { Button } from '@frontend/components/Button';
import { PageTransition } from '@frontend/components/PageTransition';
import { useApiClient } from '@frontend/lib/api-client';

const inputClass =
  'border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2';

export const AccountPage = () => {
  const apiClient = useApiClient();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const isValid =
    currentPassword.length > 0 &&
    newPassword.length >= 8 &&
    confirmPassword === newPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || isSubmitting) return;

    setFeedback(null);
    setIsSubmitting(true);

    try {
      const response = await apiClient.post('/auth/change-password', {
        currentPassword,
        newPassword,
      });

      if (response.error) {
        setFeedback({ type: 'error', message: response.error.message });
      } else {
        setFeedback({ type: 'success', message: response.message || t`Password changed successfully.` });
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch {
      setFeedback({ type: 'error', message: t`An unexpected error occurred.` });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PageTransition>
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">{t`Account`}</h1>

      <div className="border-border bg-background mt-6 rounded-lg border p-6">
        <h2 className="mb-4 text-lg font-semibold">{t`Change Password`}</h2>

        <AnimatePresence mode="wait">
          {feedback && (
            <motion.div
              key={feedback.type}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className={`mb-4 flex items-center gap-2 rounded-md border px-4 py-3 text-sm ${
                feedback.type === 'success'
                  ? 'border-success/30 bg-success/10 text-success'
                  : 'border-error/30 bg-error/10 text-error'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle size={20} weight="duotone" />
              ) : (
                <WarningCircle size={20} weight="duotone" />
              )}
              <span>{feedback.message}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="current-password" className="text-sm font-medium">
              {t`Current Password`}
            </label>
            <input
              id="current-password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              className={inputClass}
              placeholder={t`Enter current password`}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="new-password" className="text-sm font-medium">
              {t`New Password`}
            </label>
            <input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={8}
              className={inputClass}
              placeholder={t`Min. 8 characters`}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="confirm-password" className="text-sm font-medium">
              {t`Confirm New Password`}
            </label>
            <input
              id="confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className={inputClass}
              placeholder={t`Re-enter new password`}
            />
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

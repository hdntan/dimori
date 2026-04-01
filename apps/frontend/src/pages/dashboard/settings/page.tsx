import { useEffect, useState } from 'react';

import { t } from '@lingui/macro';
import { Buildings, CheckCircle, Copy, Eye, EyeSlash, FloppyDisk, Lock, SignOut, UserCircle, XCircle } from '@phosphor-icons/react';
import { motion } from 'framer-motion';

import { Badge } from '@frontend/components/Badge';
import { Button } from '@frontend/components/Button';
import { PageTransition } from '@frontend/components/PageTransition';
import { useUpdateWorkspace, useWorkspaceMembers } from '@frontend/hooks/useWorkspace';
import { useAuth } from '@frontend/hooks/useAuth';
import { useApiClient } from '@frontend/lib/api-client';
import { PASSWORD_RULES, getPasswordStrength, isPasswordValid } from '@frontend/lib/password-validation';
import { cn } from '@frontend/lib/utils';
import { useAuthStore } from '@frontend/stores/auth';
import { useToastStore } from '@frontend/stores/toast';

const inputClass =
  'border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 transition-colors';

const roleVariant = (role: string) => {
  switch (role) {
    case 'OWNER': return 'primary';
    case 'ADMIN': return 'warning';
    default: return 'secondary';
  }
};

export const SettingsPage = () => {
  const { user } = useAuthStore();
  const workspaceId = user?.workspaceId;
  const isOwner = user?.workspaceRole === 'OWNER';
  const { data: members } = useWorkspaceMembers(isOwner ? workspaceId : undefined);
  const updateWorkspace = useUpdateWorkspace();
  const { logout } = useAuth();
  const apiClient = useApiClient();
  const addToast = useToastStore((s) => s.addToast);

  // Workspace state
  const [wsName, setWsName] = useState('');
  const [wsLoaded, setWsLoaded] = useState(false);

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isValid = currentPassword.length > 0 && isPasswordValid(newPassword) && confirmPassword === newPassword;

  useEffect(() => {
    if (!workspaceId || wsLoaded || !isOwner) return;
    apiClient.get(`/workspaces`).then((result) => {
      if (!result.error) {
        const workspaces = (result.data as any)?.data;
        const ws = workspaces?.find((w: any) => w.id === workspaceId);
        if (ws) { setWsName(ws.name); setWsLoaded(true); }
      }
    });
  }, [workspaceId, wsLoaded, apiClient, isOwner]);

  const handleSaveWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceId || !wsName.trim()) return;
    try {
      await updateWorkspace.mutateAsync({ workspaceId, name: wsName });
      addToast(t`Workspace name updated`);
    } catch {
      addToast(t`Failed to update workspace name`, 'error');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const response = await apiClient.post('/auth/change-password', { currentPassword, newPassword });
      if (response.error) {
        addToast(response.error.message || t`Failed to change password`, 'error');
      } else {
        addToast(t`Password changed successfully`);
        setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
      }
    } catch {
      addToast(t`An unexpected error occurred`, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PageTransition>
      <div className="mx-auto max-w-2xl pb-8">
        <div>
          <h1 className="text-2xl font-bold">{t`Settings`}</h1>
          <p className="text-muted-foreground mt-1 text-sm">{t`Manage your account and workspace preferences`}</p>
        </div>

        {/* Profile card */}
        <motion.div
          className="border-border/50 mt-6 rounded-xl border p-5"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
        >
          <div className="flex items-center gap-2 mb-4">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10">
              <UserCircle size={14} weight="duotone" className="text-primary" />
            </div>
            <h2 className="text-sm font-semibold">{t`Profile`}</h2>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="bg-primary/10 text-primary flex h-12 w-12 items-center justify-center rounded-full text-lg font-bold">
                {(user?.displayName || user?.username || '?')[0].toUpperCase()}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background bg-emerald-400" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-semibold truncate">{user?.displayName || user?.username}</p>
                {user?.workspaceRole && (
                  <Badge variant={roleVariant(user.workspaceRole) as any} className="text-[10px] px-1.5 py-0">
                    {user.workspaceRole}
                  </Badge>
                )}
              </div>
              <p className="text-muted-foreground/50 mt-0.5 text-xs">@{user?.username}</p>
            </div>
          </div>
        </motion.div>

        {/* Workspace Settings — OWNER only */}
        {isOwner && (
          <motion.div
            className="border-border/50 mt-4 rounded-xl border p-6"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <div className="flex items-center gap-2 mb-4">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/10">
                <Buildings size={14} weight="duotone" className="text-amber-500" />
              </div>
              <h2 className="text-sm font-semibold">{t`Workspace`}</h2>
            </div>
            <form onSubmit={handleSaveWorkspace} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">{t`Workspace Name`}</label>
                  <input
                    type="text"
                    value={wsName}
                    onChange={(e) => setWsName(e.target.value)}
                    required
                    className={inputClass}
                    placeholder={t`Workspace name`}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">{t`Workspace ID`}</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={workspaceId || ''}
                      readOnly
                      className={cn(inputClass, 'cursor-not-allowed pr-9 font-mono text-xs text-muted-foreground')}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (workspaceId) {
                          navigator.clipboard.writeText(workspaceId);
                          addToast(t`Copied workspace ID`);
                        }
                      }}
                      className="text-muted-foreground/40 hover:text-foreground absolute right-3 top-1/2 -translate-y-1/2 transition-colors"
                      tabIndex={-1}
                    >
                      <Copy size={14} />
                    </button>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-border/30 pt-4">
                <p className="text-muted-foreground/40 text-[10px]">
                  {members?.length ?? 0} {t`members`}
                </p>
                <Button type="submit" size="sm" disabled={!wsName.trim() || updateWorkspace.isPending} className="gap-1.5">
                  <FloppyDisk size={12} />
                  {updateWorkspace.isPending ? t`Saving...` : t`Save`}
                </Button>
              </div>
            </form>
          </motion.div>
        )}

        {/* Change Password — all roles */}
        <motion.div
          className="border-border/50 mt-4 rounded-xl border p-6"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: isOwner ? 0.15 : 0.1 }}
        >
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10">
              <Lock size={14} weight="duotone" className="text-emerald-500" />
            </div>
            <div>
              <h2 className="text-sm font-semibold">{t`Change Password`}</h2>
              <p className="text-muted-foreground text-xs">{t`Must include uppercase, lowercase, number, and special character.`}</p>
            </div>
          </div>

          <form onSubmit={handleChangePassword} className="mt-4 space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">{t`Current Password`}</label>
              <div className="relative">
                <input
                  type={showCurrent ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  className={cn(inputClass, 'pr-10')}
                  placeholder={t`Enter current password`}
                />
                <button type="button" onClick={() => setShowCurrent(!showCurrent)} className="text-muted-foreground hover:text-foreground absolute right-3 top-1/2 -translate-y-1/2 transition-colors" tabIndex={-1}>
                  {showCurrent ? <EyeSlash size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">{t`New Password`}</label>
                <div className="relative">
                  <input
                    type={showNew ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={8}
                    className={cn(inputClass, 'pr-10')}
                    placeholder={t`Strong password`}
                  />
                  <button type="button" onClick={() => setShowNew(!showNew)} className="text-muted-foreground hover:text-foreground absolute right-3 top-1/2 -translate-y-1/2 transition-colors" tabIndex={-1}>
                    {showNew ? <EyeSlash size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">{t`Confirm`}</label>
                <div className="relative">
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    className={cn(inputClass, 'pr-10')}
                    placeholder={t`Repeat password`}
                  />
                  <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="text-muted-foreground hover:text-foreground absolute right-3 top-1/2 -translate-y-1/2 transition-colors" tabIndex={-1}>
                    {showConfirm ? <EyeSlash size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </div>
            </div>
            {/* Password strength indicator */}
            {newPassword.length > 0 && (
              <div className="space-y-2">
                <div className="flex gap-1">
                  {Array.from({ length: PASSWORD_RULES.length }).map((_, i) => (
                    <div
                      key={i}
                      className={cn(
                        'h-1 flex-1 rounded-full transition-colors',
                        i < getPasswordStrength(newPassword)
                          ? getPasswordStrength(newPassword) <= 2
                            ? 'bg-error'
                            : getPasswordStrength(newPassword) <= 4
                              ? 'bg-amber-400'
                              : 'bg-emerald-400'
                          : 'bg-muted'
                      )}
                    />
                  ))}
                </div>
                <div className="space-y-0.5">
                  {PASSWORD_RULES.map((rule) => {
                    const passed = rule.test(newPassword);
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
            {confirmPassword.length > 0 && confirmPassword !== newPassword && (
              <p className="text-error text-xs">{t`Passwords do not match.`}</p>
            )}
            <div className="flex items-center justify-between border-t border-border/30 pt-4">
              <p className="text-muted-foreground/40 text-[10px]">
                {isValid ? t`Ready to update` : t`Fill all fields to continue`}
              </p>
              <Button type="submit" size="sm" disabled={!isValid || isSubmitting} className="gap-1.5">
                <Lock size={12} />
                {isSubmitting ? t`Changing...` : t`Change Password`}
              </Button>
            </div>
          </form>
        </motion.div>

        {/* Session */}
        <motion.div
          className="border-border/50 mt-4 rounded-xl border p-5"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: isOwner ? 0.2 : 0.15 }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-500/10">
                <SignOut size={14} weight="duotone" className="text-rose-500" />
              </div>
              <div>
                <h2 className="text-sm font-semibold">{t`Session`}</h2>
                <p className="text-muted-foreground/50 text-xs">{t`Sign out of your account on this device`}</p>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={logout} className="text-rose-500 hover:text-rose-400 hover:bg-rose-500/10 gap-1.5">
              <SignOut size={12} />
              {t`Sign Out`}
            </Button>
          </div>
        </motion.div>
      </div>
    </PageTransition>
  );
};

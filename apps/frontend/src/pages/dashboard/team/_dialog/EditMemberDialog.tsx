import { useState } from 'react';

import { t } from '@lingui/macro';
import { Eye, EyeSlash, PencilSimple } from '@phosphor-icons/react';

import { Button } from '@frontend/components/Button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@frontend/components/Dialog';
import { useUpdateMember, type WorkspaceMember } from '@frontend/hooks/useWorkspace';
import { cn } from '@frontend/lib/utils';
import { useToastStore } from '@frontend/stores/toast';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
  member: WorkspaceMember;
};

const inputClass =
  'border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 transition-colors';

export const EditMemberDialog = ({ open, onOpenChange, workspaceId, member }: Props) => {
  const [displayName, setDisplayName] = useState(member.displayName || '');
  const [role, setRole] = useState(member.role);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const updateMember = useUpdateMember();
  const addToast = useToastStore((s) => s.addToast);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const changes: Record<string, string> = {};
    if (displayName !== (member.displayName || '')) changes.displayName = displayName;
    if (role !== member.role) changes.role = role;
    if (password.trim()) changes.password = password;

    if (Object.keys(changes).length === 0) {
      onOpenChange(false);
      return;
    }

    try {
      await updateMember.mutateAsync({ workspaceId, userId: member.userId, ...changes });
      addToast(t`Member "${member.username}" updated`);
      setPassword('');
      onOpenChange(false);
    } catch {
      addToast(t`Failed to update member`, 'error');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md gap-0 overflow-hidden p-0">
        {/* Header with avatar */}
        <DialogHeader className="px-5 pt-5 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-sm font-bold text-muted-foreground">
              {(member.displayName || member.username)[0].toUpperCase()}
            </div>
            <div>
              <DialogTitle>{t`Edit Member`}</DialogTitle>
              <p className="text-muted-foreground/60 mt-0.5 text-xs">@{member.username}</p>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="space-y-3 px-5 py-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">{t`Display Name`}</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className={inputClass}
                  placeholder={t`Display name`}
                  autoFocus
                />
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

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">{t`Reset Password`}</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={cn(inputClass, 'pr-9')}
                  placeholder={t`Leave blank to keep current`}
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

          {/* Footer */}
          <div className="flex justify-end gap-2 border-t border-border/30 bg-muted/5 px-5 py-3">
            <Button type="button" variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
              {t`Cancel`}
            </Button>
            <Button type="submit" size="sm" disabled={updateMember.isPending} className="gap-1.5">
              <PencilSimple size={12} />
              {updateMember.isPending ? t`Saving...` : t`Save Changes`}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

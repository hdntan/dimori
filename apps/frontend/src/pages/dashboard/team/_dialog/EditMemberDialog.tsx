import { useState } from 'react';

import { t } from '@lingui/macro';

import { Button } from '@frontend/components/Button';
import { useToastStore } from '@frontend/stores/toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@frontend/components/Dialog';
import { useUpdateMember, type WorkspaceMember } from '@frontend/hooks/useWorkspace';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
  member: WorkspaceMember;
};

const inputClass =
  'border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2';

export const EditMemberDialog = ({ open, onOpenChange, workspaceId, member }: Props) => {
  const [displayName, setDisplayName] = useState(member.displayName || '');
  const [role, setRole] = useState(member.role);
  const [password, setPassword] = useState('');
  const updateMember = useUpdateMember();
  const addToast = useToastStore((s) => s.addToast);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const changes: Record<string, string> = {};
    if (displayName !== (member.displayName || '')) {
      changes.displayName = displayName;
    }
    if (role !== member.role) {
      changes.role = role;
    }
    if (password.trim()) {
      changes.password = password;
    }

    if (Object.keys(changes).length === 0) {
      onOpenChange(false);
      return;
    }

    try {
      await updateMember.mutateAsync({
        workspaceId,
        userId: member.userId,
        ...changes,
      });
      addToast(t`Member "${member.username}" updated`);
      setPassword('');
      onOpenChange(false);
    } catch {
      addToast(t`Failed to update member`, 'error');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t`Edit Member`}</DialogTitle>
          <DialogDescription>{t`Update member details for ${member.username}.`}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="edit-display-name" className="text-sm font-medium">{t`Display Name`}</label>
            <input
              id="edit-display-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className={inputClass}
              placeholder={t`Display name`}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="edit-role" className="text-sm font-medium">{t`Role`}</label>
            <select
              id="edit-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className={inputClass}
            >
              <option value="MEMBER">{t`Member`}</option>
              <option value="ADMIN">{t`Admin`}</option>
            </select>
          </div>

          <div className="space-y-2">
            <label htmlFor="edit-password" className="text-sm font-medium">{t`Reset Password`}</label>
            <input
              id="edit-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
              placeholder={t`Leave blank to keep current`}
            />
          </div>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t`Cancel`}
            </Button>
            <Button type="submit" disabled={updateMember.isPending}>
              {updateMember.isPending ? t`Saving...` : t`Save Changes`}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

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
import { useCreateMember } from '@frontend/hooks/useWorkspace';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
};

const inputClass =
  'border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2';

export const AddMemberDialog = ({ open, onOpenChange, workspaceId }: Props) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState('MEMBER');
  const createMember = useCreateMember();
  const addToast = useToastStore((s) => s.addToast);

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
      addToast(t`Member "${username}" created successfully`);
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
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t`Add Member`}</DialogTitle>
          <DialogDescription>{t`Add a new member to your workspace.`}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="member-username" className="text-sm font-medium">{t`Username`}</label>
            <input
              id="member-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoFocus
              className={inputClass}
              placeholder={t`e.g., john.doe`}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="member-password" className="text-sm font-medium">{t`Password`}</label>
            <input
              id="member-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              className={inputClass}
              placeholder={t`Minimum 8 characters`}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="member-display-name" className="text-sm font-medium">{t`Display Name`}</label>
            <input
              id="member-display-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className={inputClass}
              placeholder={t`Optional display name`}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="member-role" className="text-sm font-medium">{t`Role`}</label>
            <select
              id="member-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className={inputClass}
            >
              <option value="MEMBER">{t`Member`}</option>
              <option value="ADMIN">{t`Admin`}</option>
            </select>
          </div>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t`Cancel`}
            </Button>
            <Button type="submit" disabled={!username.trim() || !password.trim() || password.length < 8 || createMember.isPending}>
              {createMember.isPending ? t`Adding...` : t`Add Member`}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

import { useEffect, useState } from 'react';

import { t } from '@lingui/macro';

import { Button } from '@frontend/components/Button';
import { useUpdateWorkspace, useWorkspaceMembers } from '@frontend/hooks/useWorkspace';
import { useAuthStore } from '@frontend/stores/auth';

const inputClass =
  'border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2';

export const SettingsPage = () => {
  const { user } = useAuthStore();
  const workspaceId = user?.workspaceId;
  const { data: members } = useWorkspaceMembers(workspaceId);
  const updateWorkspace = useUpdateWorkspace();

  const [name, setName] = useState('');

  useEffect(() => {
    if (workspaceId) {
      setName(workspaceId);
    }
  }, [workspaceId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceId || !name.trim()) return;
    try {
      await updateWorkspace.mutateAsync({ workspaceId, name });
    } catch {
      // error handled by mutation
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">{t`Workspace Settings`}</h1>

      <div className="border-border bg-background mt-6 rounded-lg border p-6">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="workspace-name" className="text-sm font-medium">{t`Workspace Name`}</label>
            <input
              id="workspace-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className={inputClass}
              placeholder={t`Workspace name`}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">{t`Workspace ID`}</label>
            <input
              type="text"
              value={workspaceId || ''}
              readOnly
              className={`${inputClass} cursor-not-allowed opacity-60`}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">{t`Members`}</label>
            <p className="text-muted-foreground text-sm">{members?.length ?? 0} {t`member(s)`}</p>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={!name.trim() || updateWorkspace.isPending}>
              {updateWorkspace.isPending ? t`Saving...` : t`Save`}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

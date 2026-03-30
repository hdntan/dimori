import { useEffect, useState } from 'react';

import { t } from '@lingui/macro';
import { CheckCircle, WarningCircle } from '@phosphor-icons/react';
import { AnimatePresence, motion } from 'framer-motion';

import { Button } from '@frontend/components/Button';
import { PageTransition } from '@frontend/components/PageTransition';
import { useUpdateWorkspace, useWorkspaceMembers } from '@frontend/hooks/useWorkspace';
import { useApiClient } from '@frontend/lib/api-client';
import { useAuthStore } from '@frontend/stores/auth';

const inputClass =
  'border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2';

export const SettingsPage = () => {
  const { user } = useAuthStore();
  const workspaceId = user?.workspaceId;
  const { data: members } = useWorkspaceMembers(workspaceId);
  const updateWorkspace = useUpdateWorkspace();
  const apiClient = useApiClient();

  const [name, setName] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (!workspaceId || loaded) return;
    apiClient.get(`/workspaces`).then((result) => {
      if (!result.error) {
        const workspaces = (result.data as any)?.data;
        const ws = workspaces?.find((w: any) => w.id === workspaceId);
        if (ws) {
          setName(ws.name);
          setLoaded(true);
        }
      }
    });
  }, [workspaceId, loaded, apiClient]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspaceId || !name.trim()) return;
    setFeedback(null);
    try {
      await updateWorkspace.mutateAsync({ workspaceId, name });
      setFeedback({ type: 'success', message: t`Workspace name updated successfully.` });
    } catch {
      setFeedback({ type: 'error', message: t`Failed to update workspace name.` });
    }
  };

  return (
    <PageTransition>
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-bold">{t`Workspace Settings`}</h1>

        <div className="border-border bg-background mt-6 rounded-lg border p-6">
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
    </PageTransition>
  );
};

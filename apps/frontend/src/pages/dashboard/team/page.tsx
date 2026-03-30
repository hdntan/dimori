import { useState } from 'react';

import { t } from '@lingui/macro';
import { PencilSimple, PlusIcon, Trash, ToggleLeft, ToggleRight, UsersThree, UserPlus } from '@phosphor-icons/react';
import { motion } from 'framer-motion';

import { Badge } from '@frontend/components/Badge';
import { Button } from '@frontend/components/Button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@frontend/components/Dialog';
import { PageTransition } from '@frontend/components/PageTransition';
import {
  useWorkspaceMembers,
  useRemoveMember,
  useActivateMember,
  type WorkspaceMember,
} from '@frontend/hooks/useWorkspace';
import { useAuthStore } from '@frontend/stores/auth';

import { AddMemberDialog } from './_dialog/AddMemberDialog';
import { BulkAddDialog } from './_dialog/BulkAddDialog';
import { EditMemberDialog } from './_dialog/EditMemberDialog';

const roleVariant = (role: string) => {
  switch (role) {
    case 'OWNER':
      return 'primary';
    case 'ADMIN':
      return 'warning';
    default:
      return 'secondary';
  }
};

export const TeamPage = () => {
  const { user } = useAuthStore();
  const workspaceId = user?.workspaceId;
  const { data: members, isLoading, error } = useWorkspaceMembers(workspaceId);

  const [showAdd, setShowAdd] = useState(false);
  const [showBulk, setShowBulk] = useState(false);
  const [editMember, setEditMember] = useState<WorkspaceMember | null>(null);
  const [removingMember, setRemovingMember] = useState<WorkspaceMember | null>(null);

  const removeMember = useRemoveMember();
  const activateMember = useActivateMember();

  const handleRemove = async () => {
    if (!removingMember || !workspaceId) return;
    try {
      await removeMember.mutateAsync({ workspaceId, userId: removingMember.userId });
      setRemovingMember(null);
    } catch {
      // error handled by mutation
    }
  };

  const handleToggleActive = (member: WorkspaceMember) => {
    if (!workspaceId) return;
    activateMember.mutate({
      workspaceId,
      userId: member.userId,
      isActive: !member.isActive,
    });
  };

  if (!workspaceId) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <UsersThree size={48} weight="duotone" className="text-muted-foreground mb-4" />
        <h3 className="text-lg font-medium">{t`No workspace`}</h3>
        <p className="text-muted-foreground mt-1 text-sm">
          {t`Create a workspace first to manage team members.`}
        </p>
      </div>
    );
  }

  return (
    <PageTransition>
      <div>
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">{t`Team`}</h1>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setShowBulk(true)}>
              <UserPlus size={16} className="mr-2" />
              {t`Bulk Add`}
            </Button>
            <Button onClick={() => setShowAdd(true)}>
              <PlusIcon size={16} className="mr-2" />
              {t`Add Member`}
            </Button>
          </div>
        </div>

        {/* Content */}
        <div className="mt-6">
          {isLoading && (
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <motion.div
                  key={i}
                  className="bg-muted h-14 animate-pulse rounded-md"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.1 }}
                />
              ))}
            </div>
          )}

          {error && (
            <div className="bg-error/10 text-error rounded-md p-4 text-sm">
              {t`Failed to load team members. Please try again.`}
            </div>
          )}

          {!isLoading && !error && (!members || members.length === 0) && (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <UsersThree size={48} weight="duotone" className="text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium">{t`No team members`}</h3>
              <p className="text-muted-foreground mt-1 text-sm">
                {t`Add members to your workspace to collaborate.`}
              </p>
              <Button className="mt-4" onClick={() => setShowAdd(true)}>
                <PlusIcon size={16} className="mr-2" />
                {t`Add Member`}
              </Button>
            </div>
          )}

          {!isLoading && !error && members && members.length > 0 && (
            <div className="border-border rounded-lg border">
              <table className="w-full">
                <thead>
                  <tr className="border-border text-muted-foreground border-b text-left text-sm">
                    <th className="px-4 py-3 font-medium">{t`Username`}</th>
                    <th className="px-4 py-3 font-medium">{t`Display Name`}</th>
                    <th className="px-4 py-3 font-medium">{t`Role`}</th>
                    <th className="px-4 py-3 font-medium">{t`Status`}</th>
                    <th className="hidden px-4 py-3 font-medium md:table-cell">{t`Joined`}</th>
                    <th className="px-4 py-3 font-medium">{t`Actions`}</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((member: WorkspaceMember, index: number) => (
                    <motion.tr
                      key={member.userId}
                      className="border-border border-b transition-colors last:border-0"
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <td className="px-4 py-3 text-sm font-medium">{member.username}</td>
                      <td className="text-muted-foreground px-4 py-3 text-sm">
                        {member.displayName || '-'}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={roleVariant(member.role) as any}>{member.role}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={member.isActive ? 'success' : 'secondary'}>
                          {member.isActive ? t`Active` : t`Inactive`}
                        </Badge>
                      </td>
                      <td className="text-muted-foreground hidden px-4 py-3 text-sm md:table-cell">
                        {new Date(member.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        {member.role !== 'OWNER' && (
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditMember(member)}
                              title={t`Edit`}
                            >
                              <PencilSimple size={16} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleToggleActive(member)}
                              title={member.isActive ? t`Deactivate` : t`Activate`}
                            >
                              {member.isActive ? (
                                <ToggleRight size={16} />
                              ) : (
                                <ToggleLeft size={16} />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setRemovingMember(member)}
                              title={t`Remove`}
                            >
                              <Trash size={16} />
                            </Button>
                          </div>
                        )}
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Confirm Remove Dialog */}
        <Dialog open={!!removingMember} onOpenChange={(open) => !open && setRemovingMember(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{t`Remove Member`}</DialogTitle>
              <DialogDescription>
                {t`Remove ${removingMember?.username ?? ''} from the workspace? They will lose access to all projects and credentials.`}
              </DialogDescription>
            </DialogHeader>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRemovingMember(null)}>{t`Cancel`}</Button>
              <Button variant="destructive" onClick={handleRemove} disabled={removeMember.isPending}>
                {removeMember.isPending ? t`Removing...` : t`Remove`}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Dialogs */}
        <AddMemberDialog open={showAdd} onOpenChange={setShowAdd} workspaceId={workspaceId} />
        <BulkAddDialog open={showBulk} onOpenChange={setShowBulk} workspaceId={workspaceId} />
        {editMember && (
          <EditMemberDialog
            open={!!editMember}
            onOpenChange={(open) => !open && setEditMember(null)}
            workspaceId={workspaceId}
            member={editMember}
          />
        )}
      </div>
    </PageTransition>
  );
};

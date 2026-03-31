import { useState } from 'react';

import { t } from '@lingui/macro';
import { CaretDown, MagnifyingGlass, PencilSimple, PlusIcon, Trash, ToggleLeft, ToggleRight, UsersThree, UserPlus } from '@phosphor-icons/react';
import { motion } from 'framer-motion';

import { Badge } from '@frontend/components/Badge';
import { Button } from '@frontend/components/Button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@frontend/components/Dialog';
import { EmptyState } from '@frontend/components/EmptyState';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@frontend/components/ui/dropdown-menu';
import { cn } from '@frontend/lib/utils';
import { PageTransition } from '@frontend/components/PageTransition';
import { useToastStore } from '@frontend/stores/toast';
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
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const removeMember = useRemoveMember();
  const activateMember = useActivateMember();
  const addToast = useToastStore((s) => s.addToast);

  const handleRemove = async () => {
    if (!removingMember || !workspaceId) return;
    try {
      await removeMember.mutateAsync({ workspaceId, userId: removingMember.userId });
      addToast(t`${removingMember.username} removed from workspace`);
      setRemovingMember(null);
    } catch {
      addToast(t`Failed to remove member`, 'error');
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
          <div>
            <h1 className="text-2xl font-bold">{t`Team`}</h1>
            {members && (
              <p className="text-muted-foreground mt-1 text-sm">
                {members.length} {members.length === 1 ? t`member` : t`members`}
              </p>
            )}
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" className="gap-1.5">
                <PlusIcon size={14} />
                {t`Add Members`}
                <CaretDown size={12} className="ml-0.5 opacity-60" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-background border-border min-w-[160px]">
              <DropdownMenuItem
                className="cursor-pointer gap-2 hover:bg-muted focus:bg-muted"
                onClick={() => setShowAdd(true)}
              >
                <UserPlus size={14} />
                {t`Add one member`}
              </DropdownMenuItem>
              <DropdownMenuItem
                className="cursor-pointer gap-2 hover:bg-muted focus:bg-muted"
                onClick={() => setShowBulk(true)}
              >
                <UsersThree size={14} />
                {t`Bulk add (CSV)`}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Role filter */}
        {members && members.length > 1 && (
          <div className="mt-4 flex gap-1.5">
            {['ALL', 'OWNER', 'ADMIN', 'MEMBER'].map((r) => {
              const count = r === 'ALL' ? members.length : members.filter((m) => m.role === r).length;
              if (r !== 'ALL' && count === 0) return null;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                    roleFilter === r
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  )}
                >
                  {r === 'ALL' ? t`All` : r.charAt(0) + r.slice(1).toLowerCase()}
                  <span className="ml-1.5 tabular-nums opacity-50">{count}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Search */}
        {members && members.length > 3 && (
          <div className="relative mt-3">
            <MagnifyingGlass size={14} className="text-muted-foreground/40 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t`Search members...`}
              className="border-border/30 bg-muted/10 placeholder:text-muted-foreground/30 focus-visible:ring-primary h-9 w-full rounded-lg border pl-9 pr-3 text-sm focus-visible:outline-none focus-visible:ring-1"
            />
          </div>
        )}

        {/* Content */}
        <div className="mt-4">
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
            <EmptyState
              icon={UsersThree}
              title={t`No team members`}
              description={t`Add members to your workspace to collaborate.`}
              actionLabel={t`Add Members`}
              onAction={() => setShowAdd(true)}
            />
          )}

          {!isLoading && !error && members && members.length > 0 && (
            <div className="space-y-2">
              {members
                .filter((m) => roleFilter === 'ALL' || m.role === roleFilter)
                .filter((m) => {
                  if (!searchQuery) return true;
                  const q = searchQuery.toLowerCase();
                  return m.username.toLowerCase().includes(q) || (m.displayName || '').toLowerCase().includes(q);
                })
                .map((member: WorkspaceMember, index: number) => (
                <motion.div
                  key={member.userId}
                  className={cn(
                    'group flex items-center gap-4 rounded-xl border px-4 py-3.5 transition-all',
                    member.role === 'OWNER'
                      ? 'border-primary/20 bg-primary/[0.02] hover:border-primary/30'
                      : 'border-border/50 hover:border-border'
                  )}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                >
                  {/* Avatar with status dot */}
                  <div className="relative">
                    <div className={cn(
                      'flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold',
                      member.role === 'OWNER' ? 'bg-primary/15 text-primary' :
                      member.role === 'ADMIN' ? 'bg-amber-500/10 text-amber-400' :
                      'bg-muted text-muted-foreground'
                    )}>
                      {(member.displayName || member.username)[0].toUpperCase()}
                    </div>
                    {/* Online/offline dot */}
                    <span className={cn(
                      'absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background',
                      member.isActive ? 'bg-emerald-400' : 'bg-muted-foreground/30'
                    )} />
                  </div>

                  {/* Info */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold">{member.displayName || member.username}</p>
                      <Badge variant={roleVariant(member.role) as any} className="text-[10px] px-1.5 py-0">
                        {member.role}
                      </Badge>
                    </div>
                    <p className="text-muted-foreground/50 mt-0.5 text-xs">
                      @{member.username}
                      <span className="mx-1">·</span>
                      {t`Joined`} {new Date(member.createdAt).toLocaleDateString()}
                      {!member.isActive && (
                        <>
                          <span className="mx-1">·</span>
                          <span className="text-muted-foreground/40">{t`Inactive`}</span>
                        </>
                      )}
                    </p>
                  </div>

                  {/* Actions */}
                  {member.role !== 'OWNER' && (
                    <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        onClick={() => setEditMember(member)}
                        title={t`Edit`}
                      >
                        <PencilSimple size={14} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        onClick={() => handleToggleActive(member)}
                        title={member.isActive ? t`Deactivate` : t`Activate`}
                      >
                        {member.isActive ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-error"
                        onClick={() => setRemovingMember(member)}
                        title={t`Remove`}
                      >
                        <Trash size={14} />
                      </Button>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Confirm Remove Dialog */}
        <Dialog open={!!removingMember} onOpenChange={(open) => !open && setRemovingMember(null)}>
          <DialogContent className="max-w-sm gap-0 overflow-hidden p-0">
            <div className="px-5 pt-5 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-error/10">
                  <Trash size={18} weight="duotone" className="text-error" />
                </div>
                <div>
                  <DialogTitle>{t`Remove Member`}</DialogTitle>
                  <p className="text-muted-foreground/60 mt-0.5 text-xs">@{removingMember?.username}</p>
                </div>
              </div>
              <p className="text-muted-foreground mt-4 text-sm">
                {t`This will revoke their access to all projects, services, and credentials in this workspace.`}
              </p>
            </div>
            <div className="flex justify-end gap-2 border-t border-border/30 bg-muted/5 px-5 py-3">
              <Button variant="ghost" size="sm" onClick={() => setRemovingMember(null)}>{t`Cancel`}</Button>
              <Button variant="destructive" size="sm" onClick={handleRemove} disabled={removeMember.isPending} className="gap-1.5">
                <Trash size={12} />
                {removeMember.isPending ? t`Removing...` : t`Remove Member`}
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

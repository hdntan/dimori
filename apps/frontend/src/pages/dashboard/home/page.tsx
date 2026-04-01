import { t } from '@lingui/macro';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { motion } from 'framer-motion';
import {
  BriefcaseIcon,
  Desktop,
  FolderSimple,
  Globe,
  Lightning,
  PencilSimple,
  PlusIcon,
  Trash,
  UsersThree,
} from '@phosphor-icons/react';
import { useNavigate } from 'react-router';

import { Button } from '@frontend/components/Button';
import { EmptyState } from '@frontend/components/EmptyState';
import { PageTransition } from '@frontend/components/PageTransition';
import { useWorkspaceActivity } from '@frontend/hooks/useActivity';
import { useProjects } from '@frontend/hooks/useProjects';
import { useDomains } from '@frontend/hooks/useDomains';
import { useServers } from '@frontend/hooks/useServers';
import { useWorkspaceMembers } from '@frontend/hooks/useWorkspace';
import { cn } from '@frontend/lib/utils';
import { useAuthStore } from '@frontend/stores/auth';
import type { Project } from '@frontend/types/project';

dayjs.extend(relativeTime);

const staggerContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' as const } },
};

function StatCard({
  icon: Icon,
  value,
  label,
  detail,
}: {
  icon: React.ElementType;
  value: number | string;
  label: string;
  detail?: string;
}) {
  return (
    <motion.div
      variants={fadeUp}
      className="border-border rounded-xl border p-3 sm:p-5 transition-all duration-200 hover:border-primary/20 hover:shadow-md hover:shadow-primary/5"
      whileHover={{ y: -2 }}
    >
      <div className="flex items-start gap-3 sm:gap-4">
        <div className="bg-primary/10 flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-lg shrink-0">
          <Icon size={16} weight="duotone" className="text-primary sm:hidden" />
          <Icon size={20} weight="duotone" className="text-primary hidden sm:block" />
        </div>
        <div className="min-w-0">
          <p className="font-display text-xl sm:text-2xl font-bold tabular-nums">{value}</p>
          <p className="text-muted-foreground text-xs sm:text-sm">{label}</p>
          {detail && (
            <p className="text-muted-foreground/60 mt-1 text-xs truncate">{detail}</p>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function actionIcon(action: string) {
  if (action.includes('create')) return <PlusIcon size={14} weight="bold" className="text-success" />;
  if (action.includes('delete')) return <Trash size={14} weight="bold" className="text-error" />;
  if (action.includes('update')) return <PencilSimple size={14} weight="bold" className="text-primary" />;
  return <Lightning size={14} weight="bold" className="text-muted-foreground" />;
}

export function DashboardHomePage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const workspaceId = user?.workspaceId;
  const isAdmin = user?.workspaceRole === 'OWNER' || user?.workspaceRole === 'ADMIN';

  const { data: projects } = useProjects(workspaceId);
  const { data: members } = useWorkspaceMembers(workspaceId);
  const { data: servers } = useServers(workspaceId);
  const { data: domains } = useDomains(workspaceId);
  const { data: activity, isLoading: activityLoading } = useWorkspaceActivity(workspaceId, {
    limit: 10,
  });

  const getMemberName = (userId: string) => {
    const member = members?.find((m) => m.userId === userId);
    return member?.displayName || member?.username || userId.slice(0, 8);
  };

  const getProjectName = (projectId: string) => {
    const project = projects?.find((p: Project) => p.id === projectId);
    return project?.name || projectId.slice(0, 8);
  };

  const projectCount = projects?.length ?? 0;
  const activeCount = projects?.filter((p) => p.status === 'ACTIVE').length ?? 0;
  const completedCount = projects?.filter((p) => p.status === 'COMPLETED').length ?? 0;
  const servicesCount = projects?.reduce((sum, p) => sum + (p.servicesCount ?? 0), 0) ?? 0;
  const memberCount = members?.length ?? 0;
  const serverCount = servers?.length ?? 0;
  const domainCount = domains?.length ?? 0;

  const displayName = user?.displayName || user?.username || 'there';

  return (
    <PageTransition>
      <div>
        {/* Welcome header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="font-display text-2xl font-bold">
            {t`Welcome back, ${displayName}`}
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {t`Here's what's happening in your workspace today.`}
          </p>
        </motion.div>

        {/* Stat cards */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="show"
          className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5"
        >
          <StatCard
            icon={FolderSimple}
            value={projectCount}
            label={t`Projects`}
            detail={t`${activeCount} active, ${completedCount} completed`}
          />
          <StatCard
            icon={BriefcaseIcon}
            value={servicesCount}
            label={t`Services`}
          />
          <StatCard
            icon={Desktop}
            value={serverCount}
            label={t`Servers`}
          />
          <StatCard
            icon={Globe}
            value={domainCount}
            label={t`Domains`}
          />
        </motion.div>

        {/* Activity feed + Quick actions */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Activity feed */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="border-border lg:col-span-2 rounded-xl border p-5"
          >
            <h2 className="font-display text-lg font-semibold mb-4">{t`Recent Activity`}</h2>

            {activityLoading ? (
              <div className="space-y-3">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="bg-muted h-10 animate-pulse rounded-lg" />
                ))}
              </div>
            ) : !activity || activity.length === 0 ? (
              <EmptyState
                icon={Lightning}
                title={t`No recent activity`}
                description={t`Activity will appear here as your team makes changes.`}
                className="py-8"
              />
            ) : (
              <ul className="divide-y divide-border">
                {activity.map((entry) => (
                  <li key={entry.id} className="flex items-center gap-3 py-3">
                    <div className="bg-muted flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
                      {actionIcon(entry.action)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm">
                        <span className="font-medium">{getMemberName(entry.user_id)}</span>
                        {' '}{entry.action}
                        {entry.target_type && (
                          <span className="text-muted-foreground"> {entry.target_type}</span>
                        )}
                        {entry.project_id && (
                          <span className="text-muted-foreground">
                            {' '}{t`in`}{' '}
                            <span className="font-medium text-foreground">
                              {getProjectName(entry.project_id)}
                            </span>
                          </span>
                        )}
                      </p>
                    </div>
                    <span className="text-muted-foreground/60 shrink-0 text-xs">
                      {dayjs(entry.created_at).fromNow()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>

          {/* Quick actions */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="border-border rounded-xl border p-5"
          >
            <h2 className="font-display text-lg font-semibold mb-4">{t`Quick Actions`}</h2>
            <div className="space-y-2">
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => navigate('/dashboard/projects')}
              >
                <PlusIcon size={16} className="mr-2" />
                {t`Create Project`}
              </Button>

              {isAdmin && (
                <>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => navigate('/dashboard/team')}
                  >
                    <UsersThree size={16} className="mr-2" />
                    {t`Add Member`}
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => navigate('/dashboard/settings')}
                  >
                    <BriefcaseIcon size={16} className="mr-2" />
                    {t`Workspace Settings`}
                  </Button>
                </>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </PageTransition>
  );
}

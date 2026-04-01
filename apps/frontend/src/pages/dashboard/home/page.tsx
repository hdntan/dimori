import { t } from '@lingui/macro';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { motion } from 'framer-motion';
import {
  BriefcaseIcon,
  Clock,
  Desktop,
  FolderSimple,
  Globe,
  Lightning,
  PencilSimple,
  PlusIcon,
  Timer,
  Trash,
  UsersThree,
} from '@phosphor-icons/react';
import { useNavigate } from 'react-router';

import { Button } from '@frontend/components/Button';
import { EmptyState } from '@frontend/components/EmptyState';
import { PageTransition } from '@frontend/components/PageTransition';
import { useWorkspaceActivity } from '@frontend/hooks/useActivity';
import { useClockStatus, formatMinutes } from '@frontend/hooks/useTimeTracking';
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
  iconColor,
  iconBg,
  value,
  label,
  detail,
  onClick,
}: {
  icon: React.ElementType;
  iconColor?: string;
  iconBg?: string;
  value: number | string;
  label: string;
  detail?: string;
  onClick?: () => void;
}) {
  return (
    <motion.div
      variants={fadeUp}
      className={cn(
        'rounded-xl border p-3 sm:p-4 transition-all duration-200',
        onClick
          ? 'border-border cursor-pointer hover:border-primary/20 hover:shadow-md hover:shadow-primary/5'
          : 'border-border/50'
      )}
      whileHover={onClick ? { y: -2 } : undefined}
      onClick={onClick}
    >
      <div className="flex items-center gap-3">
        <div className={cn('flex h-9 w-9 items-center justify-center rounded-lg shrink-0', iconBg || 'bg-primary/10')}>
          <Icon size={16} weight="duotone" className={iconColor || 'text-primary'} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg sm:text-xl font-bold tabular-nums leading-tight">{value}</p>
          <p className="text-muted-foreground text-[11px] sm:text-xs">{label}</p>
        </div>
      </div>
      {detail && (
        <p className="text-muted-foreground/50 mt-2 text-[10px] sm:text-xs line-clamp-1">{detail}</p>
      )}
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
  const { data: clockStatus } = useClockStatus(workspaceId);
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
  const serverCount = servers?.length ?? 0;
  const domainCount = domains?.length ?? 0;

  const displayName = user?.displayName || user?.username || 'there';

  return (
    <PageTransition>
      <div className="pb-8">
        {/* Welcome header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="font-display text-xl sm:text-2xl font-bold">
            {t`Welcome back, ${displayName}`}
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {isAdmin
              ? t`Here's your workspace overview.`
              : t`Here's what's happening in your workspace today.`}
          </p>
        </motion.div>

        {/* Stat cards */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="show"
          className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-4"
        >
          <StatCard
            icon={FolderSimple}
            iconBg="bg-blue-500/10"
            iconColor="text-blue-400"
            value={projectCount}
            label={t`Projects`}
            detail={`${activeCount} ${t`active`}, ${completedCount} ${t`completed`}`}
            onClick={() => navigate('/dashboard/projects')}
          />
          <StatCard
            icon={BriefcaseIcon}
            iconBg="bg-violet-500/10"
            iconColor="text-violet-400"
            value={servicesCount}
            label={t`Services`}
            onClick={() => navigate('/dashboard/projects')}
          />
          <StatCard
            icon={Desktop}
            iconBg="bg-amber-500/10"
            iconColor="text-amber-400"
            value={serverCount}
            label={t`Servers`}
            onClick={() => navigate('/dashboard/servers')}
          />
          <StatCard
            icon={Globe}
            iconBg="bg-emerald-500/10"
            iconColor="text-emerald-400"
            value={domainCount}
            label={t`Domains`}
            onClick={() => navigate('/dashboard/domains')}
          />
        </motion.div>

        {/* Activity feed + Quick actions */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
          {/* Activity feed */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="border-border/50 lg:col-span-2 rounded-xl border p-4 sm:p-5"
          >
            <h2 className="font-display text-sm sm:text-base font-semibold mb-3 sm:mb-4">{t`Recent Activity`}</h2>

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
              <ul className="divide-y divide-border/50">
                {activity.map((entry) => (
                  <li key={entry.id} className="flex items-start gap-3 py-2.5 sm:py-3">
                    <div className="bg-muted flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full mt-0.5">
                      {actionIcon(entry.action)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-sm leading-relaxed">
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
                      <span className="text-muted-foreground/40 text-[10px] sm:hidden">
                        {dayjs(entry.created_at).fromNow()}
                      </span>
                    </div>
                    <span className="text-muted-foreground/50 shrink-0 text-xs hidden sm:block">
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
            className="border-border/50 rounded-xl border p-4 sm:p-5"
          >
            <h2 className="font-display text-sm sm:text-base font-semibold mb-3 sm:mb-4">{t`Quick Actions`}</h2>
            <div className="space-y-1.5">
              <Button
                variant="ghost"
                className="w-full justify-start gap-2.5 h-10 text-sm text-muted-foreground hover:text-foreground"
                onClick={() => navigate('/dashboard/projects')}
              >
                <FolderSimple size={16} weight="duotone" className="text-blue-400" />
                {t`Create Project`}
              </Button>
              <Button
                variant="ghost"
                className="w-full justify-start gap-2.5 h-10 text-sm text-muted-foreground hover:text-foreground"
                onClick={() => navigate('/dashboard/timesheet')}
              >
                <Timer size={16} weight="duotone" className="text-rose-400" />
                {isAdmin ? t`Team Timesheet` : t`Timesheet`}
                {!isAdmin && clockStatus?.todayMinutes ? (
                  <span className="ml-auto text-[10px] tabular-nums text-muted-foreground/40">
                    {formatMinutes(clockStatus.todayMinutes)}
                  </span>
                ) : null}
              </Button>
              <Button
                variant="ghost"
                className="w-full justify-start gap-2.5 h-10 text-sm text-muted-foreground hover:text-foreground"
                onClick={() => navigate('/dashboard/servers')}
              >
                <Desktop size={16} weight="duotone" className="text-amber-400" />
                {t`Add Server`}
              </Button>
              <Button
                variant="ghost"
                className="w-full justify-start gap-2.5 h-10 text-sm text-muted-foreground hover:text-foreground"
                onClick={() => navigate('/dashboard/domains')}
              >
                <Globe size={16} weight="duotone" className="text-emerald-400" />
                {t`Add Domain`}
              </Button>
              {isAdmin && (
                <>
                  <Button
                    variant="ghost"
                    className="w-full justify-start gap-2.5 h-10 text-sm text-muted-foreground hover:text-foreground"
                    onClick={() => navigate('/dashboard/team')}
                  >
                    <UsersThree size={16} weight="duotone" className="text-violet-400" />
                    {t`Add Member`}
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

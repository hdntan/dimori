import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { motion } from 'framer-motion';
import {
  Briefcase as BriefcaseIcon,
  FolderSimple,
  Lightning,
  Plus as PlusIcon,
  UsersThree,
} from '@phosphor-icons/react';
import { useNavigate } from 'react-router';

import { PageTransition } from '@frontend/components/PageTransition';
import { useProjects } from '@frontend/hooks/useProjects';
import { useWorkspaceMembers } from '@frontend/hooks/useWorkspace';
import { useWorkspaceActivity } from '@frontend/hooks/useActivity';
import { useAuthStore } from '@frontend/stores/auth';
import { cn } from '@frontend/lib/utils';
import type { Project } from '@frontend/types/project';

dayjs.extend(relativeTime);

const staggerContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35 } },
};

function StatCard({
  icon,
  iconBg,
  value,
  label,
  detail,
}: {
  icon: React.ReactNode;
  iconBg: string;
  value: number | string;
  label: string;
  detail?: string;
}) {
  return (
    <motion.div
      variants={fadeUp}
      className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800"
    >
      <div className="flex items-start gap-4">
        <div className={cn('flex h-10 w-10 items-center justify-center rounded-lg', iconBg)}>
          {icon}
        </div>
        <div>
          <p className="font-display text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
          <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
          {detail && (
            <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">{detail}</p>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function actionIcon(action: string) {
  switch (true) {
    case action.includes('create'):
      return <PlusIcon weight="bold" className="h-4 w-4 text-green-600" />;
    case action.includes('update'):
      return <Lightning weight="bold" className="h-4 w-4 text-blue-600" />;
    case action.includes('delete'):
      return <Lightning weight="bold" className="h-4 w-4 text-red-600" />;
    default:
      return <Lightning weight="bold" className="h-4 w-4 text-slate-500" />;
  }
}

export function DashboardHomePage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const workspaceId = user?.workspaceId;
  const isAdmin = user?.workspaceRole === 'OWNER' || user?.workspaceRole === 'ADMIN';

  const { data: projects } = useProjects(workspaceId);
  const { data: members } = useWorkspaceMembers(workspaceId);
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

  const displayName = user?.displayName || user?.username || 'there';

  return (
    <PageTransition>
      <div className="mx-auto max-w-6xl space-y-8 p-6">
        {/* Welcome header */}
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Welcome back, {displayName}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Here&apos;s what&apos;s happening in your workspace today.
          </p>
        </motion.div>

        {/* Stat cards */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 gap-4 sm:grid-cols-3"
        >
          <StatCard
            icon={<FolderSimple weight="duotone" className="h-5 w-5 text-blue-600" />}
            iconBg="bg-blue-50 dark:bg-blue-900/30"
            value={projectCount}
            label="Projects"
            detail={`${activeCount} active, ${completedCount} completed`}
          />
          <StatCard
            icon={<BriefcaseIcon weight="duotone" className="h-5 w-5 text-violet-600" />}
            iconBg="bg-violet-50 dark:bg-violet-900/30"
            value={servicesCount}
            label="Services"
          />
          <StatCard
            icon={<UsersThree weight="duotone" className="h-5 w-5 text-emerald-600" />}
            iconBg="bg-emerald-50 dark:bg-emerald-900/30"
            value={isAdmin ? memberCount : '--'}
            label="Team Members"
            detail={isAdmin ? undefined : 'Visible to admins'}
          />
        </motion.div>

        {/* Activity feed + Quick actions */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Activity feed (left 2/3) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800"
          >
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white mb-4">
              Recent Activity
            </h2>

            {activityLoading ? (
              <div className="space-y-3">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-10 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-700" />
                ))}
              </div>
            ) : !activity || activity.length === 0 ? (
              <p className="text-sm text-slate-400 dark:text-slate-500 py-8 text-center">
                No recent activity yet.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-700">
                {activity.map((entry) => (
                  <li key={entry.id} className="flex items-center gap-3 py-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-700">
                      {actionIcon(entry.action)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-slate-700 dark:text-slate-300">
                        <span className="font-medium">{getMemberName(entry.user_id)}</span>
                        {' '}
                        <span>{entry.action}</span>
                        {entry.target_type && (
                          <span className="text-slate-400"> {entry.target_type}</span>
                        )}
                        {entry.project_id && (
                          <span className="text-slate-400">
                            {' '}in{' '}
                            <span className="font-medium text-slate-600 dark:text-slate-300">
                              {getProjectName(entry.project_id)}
                            </span>
                          </span>
                        )}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs text-slate-400 dark:text-slate-500">
                      {dayjs(entry.created_at).fromNow()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>

          {/* Quick actions (right 1/3) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800"
          >
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white mb-4">
              Quick Actions
            </h2>
            <div className="space-y-3">
              <button
                onClick={() => navigate('/dashboard/projects')}
                className="flex w-full items-center gap-3 rounded-lg border border-slate-200 px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <PlusIcon weight="bold" className="h-4 w-4 text-blue-600" />
                Create Project
              </button>

              {isAdmin && (
                <>
                  <button
                    onClick={() => navigate('/dashboard/team')}
                    className="flex w-full items-center gap-3 rounded-lg border border-slate-200 px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    <UsersThree weight="bold" className="h-4 w-4 text-emerald-600" />
                    Add Member
                  </button>
                  <button
                    onClick={() => navigate('/dashboard/settings')}
                    className="flex w-full items-center gap-3 rounded-lg border border-slate-200 px-4 py-3 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    <Lightning weight="bold" className="h-4 w-4 text-violet-600" />
                    Workspace Settings
                  </button>
                </>
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </PageTransition>
  );
}

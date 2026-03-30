import { useMemo, useState } from 'react';

import { t, Trans } from '@lingui/macro';
import { Lightning, PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { motion } from 'framer-motion';

import { Button } from '@frontend/components/Button';
import { PageTransition } from '@frontend/components/PageTransition';
import { useWorkspaceActivity } from '@frontend/hooks/useActivity';
import type { ActivityEntry } from '@frontend/hooks/useActivity';
import { useProjects } from '@frontend/hooks/useProjects';
import { useWorkspaceMembers } from '@frontend/hooks/useWorkspace';
import { useAuthStore } from '@frontend/stores/auth';

dayjs.extend(relativeTime);

const PAGE_SIZE = 20;

const selectStyle =
  'border-border bg-background ring-offset-background text-sm rounded-md border px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary h-9';

type TimePreset = 'today' | '7d' | '30d' | 'all';

function getSinceDate(preset: TimePreset): string | undefined {
  switch (preset) {
    case 'today':
      return dayjs().startOf('day').toISOString();
    case '7d':
      return dayjs().subtract(7, 'day').toISOString();
    case '30d':
      return dayjs().subtract(30, 'day').toISOString();
    case 'all':
      return undefined;
  }
}

function actionIcon(action: string) {
  if (action.includes('create')) {
    return <Plus weight="bold" className="h-4 w-4 text-green-600" />;
  }
  if (action.includes('update')) {
    return <PencilSimple weight="bold" className="h-4 w-4 text-blue-600" />;
  }
  if (action.includes('delete')) {
    return <Trash weight="bold" className="h-4 w-4 text-red-600" />;
  }
  return <Lightning weight="bold" className="h-4 w-4 text-slate-500" />;
}

const staggerContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.25 } },
};

const timePresets: { key: TimePreset; label: () => string }[] = [
  { key: 'today', label: () => t`Today` },
  { key: '7d', label: () => t`Last 7 days` },
  { key: '30d', label: () => t`Last 30 days` },
  { key: 'all', label: () => t`All time` },
];

export function ActivityPage() {
  const user = useAuthStore((s) => s.user);
  const workspaceId = user?.workspaceId;

  const [timePreset, setTimePreset] = useState<TimePreset>('30d');
  const [projectFilter, setProjectFilter] = useState('');
  const [userFilter, setUserFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [limit, setLimit] = useState(PAGE_SIZE);

  const since = getSinceDate(timePreset);

  const { data: projects } = useProjects(workspaceId);
  const { data: members } = useWorkspaceMembers(workspaceId);
  const { data: activity, isLoading } = useWorkspaceActivity(workspaceId, {
    limit,
    offset: 0,
    projectId: projectFilter || undefined,
    userId: userFilter || undefined,
    action: actionFilter || undefined,
    since: since || undefined,
  });

  const memberMap = useMemo(() => {
    const map = new Map<string, string>();
    members?.forEach((m) => map.set(m.userId, m.displayName || m.username));
    return map;
  }, [members]);

  const projectMap = useMemo(() => {
    const map = new Map<string, string>();
    projects?.forEach((p) => map.set(p.id, p.name));
    return map;
  }, [projects]);

  const resolveUser = (userId: string) => memberMap.get(userId) || userId.slice(0, 8);
  const resolveProject = (projectId: string) => projectMap.get(projectId) || projectId.slice(0, 8);

  return (
    <PageTransition>
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          <Trans>Activity Log</Trans>
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          <Trans>Full history of workspace activity.</Trans>
        </p>
      </motion.div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Time presets */}
        <div className="flex gap-1">
          {timePresets.map((tp) => (
            <Button
              key={tp.key}
              variant={timePreset === tp.key ? 'default' : 'outline'}
              size="sm"
              onClick={() => {
                setTimePreset(tp.key);
                setLimit(PAGE_SIZE);
              }}
            >
              {tp.label()}
            </Button>
          ))}
        </div>

        {/* Project filter */}
        <select
          className={selectStyle}
          value={projectFilter}
          onChange={(e) => {
            setProjectFilter(e.target.value);
            setLimit(PAGE_SIZE);
          }}
        >
          <option value="">{t`All Projects`}</option>
          {projects?.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        {/* User filter */}
        <select
          className={selectStyle}
          value={userFilter}
          onChange={(e) => {
            setUserFilter(e.target.value);
            setLimit(PAGE_SIZE);
          }}
        >
          <option value="">{t`All Users`}</option>
          {members?.map((m) => (
            <option key={m.userId} value={m.userId}>
              {m.displayName || m.username}
            </option>
          ))}
        </select>

        {/* Action type filter */}
        <select
          className={selectStyle}
          value={actionFilter}
          onChange={(e) => {
            setActionFilter(e.target.value);
            setLimit(PAGE_SIZE);
          }}
        >
          <option value="">{t`All Actions`}</option>
          <option value="created">{t`Created`}</option>
          <option value="updated">{t`Updated`}</option>
          <option value="deleted">{t`Deleted`}</option>
        </select>
      </div>

      {/* Activity list */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-12 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-700" />
          ))}
        </div>
      ) : !activity || activity.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Lightning weight="duotone" className="mb-3 h-12 w-12 text-slate-300 dark:text-slate-600" />
          <p className="text-sm text-slate-400 dark:text-slate-500">
            <Trans>No activity found.</Trans>
          </p>
        </div>
      ) : (
        <>
          <motion.ul
            variants={staggerContainer}
            initial="hidden"
            animate="show"
            className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white dark:divide-slate-700 dark:border-slate-700 dark:bg-slate-800"
          >
            {activity.map((entry: ActivityEntry) => (
              <motion.li
                key={entry.id}
                variants={fadeUp}
                className="flex items-center gap-3 px-4 py-3"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-700">
                  {actionIcon(entry.action)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-slate-700 dark:text-slate-300">
                    <span className="font-medium">{resolveUser(entry.user_id)}</span>{' '}
                    <span>{entry.action}</span>
                    {entry.target_type && (
                      <span className="text-slate-400"> {entry.target_type}</span>
                    )}
                    {entry.project_id && (
                      <span className="text-slate-400">
                        {' '}
                        <Trans>in</Trans>{' '}
                        <span className="font-medium text-slate-600 dark:text-slate-300">
                          {resolveProject(entry.project_id)}
                        </span>
                      </span>
                    )}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-slate-400 dark:text-slate-500">
                  {dayjs(entry.created_at).fromNow()}
                </span>
              </motion.li>
            ))}
          </motion.ul>

          {/* Load more */}
          {activity.length >= limit && (
            <div className="flex justify-center">
              <Button
                variant="outline"
                onClick={() => setLimit((prev) => prev + PAGE_SIZE)}
              >
                <Trans>Load more</Trans>
              </Button>
            </div>
          )}
        </>
      )}
    </div>
    </PageTransition>
  );
}

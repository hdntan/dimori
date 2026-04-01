import { useMemo, useState } from 'react';

import { t, Trans } from '@lingui/macro';
import { Lightning, PencilSimple, Plus, Trash } from '@phosphor-icons/react';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { motion } from 'framer-motion';

import { Button } from '@frontend/components/Button';
import { EmptyState } from '@frontend/components/EmptyState';
import { PageTransition } from '@frontend/components/PageTransition';
import { useWorkspaceActivity } from '@frontend/hooks/useActivity';
import type { ActivityEntry } from '@frontend/hooks/useActivity';
import { useProjects } from '@frontend/hooks/useProjects';
import { useWorkspaceMembers } from '@frontend/hooks/useWorkspace';
import { cn } from '@frontend/lib/utils';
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
    return <Plus size={14} weight="bold" className="text-success" />;
  }
  if (action.includes('update')) {
    return <PencilSimple size={14} weight="bold" className="text-primary" />;
  }
  if (action.includes('delete')) {
    return <Trash size={14} weight="bold" className="text-error" />;
  }
  return <Lightning size={14} weight="bold" className="text-muted-foreground" />;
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
    <div className="pb-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t`Activity Log`}</h1>
          <p className="text-muted-foreground mt-1 text-sm">{t`Workspace change history`}</p>
        </div>
      </div>

      {/* Filter bar */}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {/* Time presets */}
        <div className="flex flex-wrap gap-1 rounded-lg bg-muted/30 p-1">
          {timePresets.map((tp) => (
            <button
              key={tp.key}
              type="button"
              onClick={() => { setTimePreset(tp.key); setLimit(PAGE_SIZE); }}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                timePreset === tp.key
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {tp.label()}
            </button>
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
      <div className="mt-4">
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-12 animate-pulse rounded-lg bg-muted" />
          ))}
        </div>
      ) : !activity || activity.length === 0 ? (
        <EmptyState
          icon={Lightning}
          title={t`No activity found`}
          description={t`Activity will appear here as your team makes changes.`}
        />
      ) : (
        <>
          <motion.ul
            variants={staggerContainer}
            initial="hidden"
            animate="show"
            className="divide-y divide-border rounded-xl border border-border"
          >
            {activity.map((entry: ActivityEntry) => (
              <motion.li
                key={entry.id}
                variants={fadeUp}
                className="flex items-center gap-3 px-4 py-3"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted">
                  {actionIcon(entry.action)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-foreground">
                    <span className="font-medium">{resolveUser(entry.user_id)}</span>{' '}
                    <span>{entry.action}</span>
                    {entry.target_type && (
                      <span className="text-muted-foreground"> {entry.target_type}</span>
                    )}
                    {entry.project_id && (
                      <span className="text-muted-foreground">
                        {' '}
                        <Trans>in</Trans>{' '}
                        <span className="font-medium text-foreground">
                          {resolveProject(entry.project_id)}
                        </span>
                      </span>
                    )}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground dark:text-muted-foreground">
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
    </div>
    </PageTransition>
  );
}

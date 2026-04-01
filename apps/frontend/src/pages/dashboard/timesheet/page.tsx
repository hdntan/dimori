import { useState } from 'react';

import { t } from '@lingui/macro';
import { CalendarBlank, Clock, Download, Timer } from '@phosphor-icons/react';
import dayjs from 'dayjs';
import isToday from 'dayjs/plugin/isToday';
import { motion } from 'framer-motion';

dayjs.extend(isToday);

import { Badge } from '@frontend/components/Badge';
import { Button } from '@frontend/components/Button';
import { EmptyState } from '@frontend/components/EmptyState';
import { PageTransition } from '@frontend/components/PageTransition';
import { useClockIn, useClockOut, useClockStatus, useTimeEntries, formatMinutes } from '@frontend/hooks/useTimeTracking';
import { useWorkspaceMembers } from '@frontend/hooks/useWorkspace';
import { getExportUrl } from '@frontend/services/time-tracking';
import { cn } from '@frontend/lib/utils';
import { useAuthStore } from '@frontend/stores/auth';
import { useToastStore } from '@frontend/stores/toast';

type Period = 'week' | 'month' | 'custom';

function getDateRange(period: Period): { from: string; to: string } {
  const now = dayjs();
  switch (period) {
    case 'week': {
      const start = now.startOf('week');
      return { from: start.toISOString(), to: now.endOf('day').toISOString() };
    }
    case 'month': {
      const start = now.startOf('month');
      return { from: start.toISOString(), to: now.endOf('day').toISOString() };
    }
    default:
      return { from: now.startOf('month').toISOString(), to: now.endOf('day').toISOString() };
  }
}

export const TimesheetPage = () => {
  const { user } = useAuthStore();
  const workspaceId = user?.workspaceId;
  const isAdmin = user?.workspaceRole === 'OWNER' || user?.workspaceRole === 'ADMIN';
  const addToast = useToastStore((s) => s.addToast);

  const [period, setPeriod] = useState<Period>('week');
  const [viewUserId, setViewUserId] = useState<string | undefined>(undefined);

  const { data: clockStatus } = useClockStatus(workspaceId);
  const clockIn = useClockIn();
  const clockOut = useClockOut();
  const { data: members } = useWorkspaceMembers(isAdmin ? workspaceId : undefined);

  const dateRange = getDateRange(period);
  const { data: entries, isLoading } = useTimeEntries(workspaceId, {
    from: dateRange.from,
    to: dateRange.to,
    userId: isAdmin && viewUserId === 'all' ? 'all' : undefined,
  });

  const isClockedIn = !!clockStatus?.currentEntry;

  if (!workspaceId) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Timer size={48} weight="duotone" className="text-muted-foreground mb-4" />
        <h3 className="text-lg font-medium">{t`No workspace`}</h3>
        <p className="text-muted-foreground mt-1 text-sm">{t`Create a workspace first to track time.`}</p>
      </div>
    );
  }

  const handleClockToggle = async () => {
    if (!workspaceId) return;
    try {
      if (isClockedIn) {
        await clockOut.mutateAsync({ workspaceId });
        addToast(t`Clocked out`);
      } else {
        await clockIn.mutateAsync({ workspaceId });
        addToast(t`Clocked in`);
      }
    } catch {
      addToast(t`Failed`, 'error');
    }
  };

  const handleExport = (exportPeriod: string) => {
    if (!workspaceId) return;
    window.open(getExportUrl(workspaceId, exportPeriod), '_blank');
  };

  // Group entries by date
  const groupedEntries = new Map<string, typeof entries>();
  entries?.forEach((entry) => {
    const date = dayjs(entry.clock_in).format('YYYY-MM-DD');
    if (!groupedEntries.has(date)) groupedEntries.set(date, []);
    groupedEntries.get(date)!.push(entry);
  });

  const totalMinutes = entries?.reduce((sum, e) => sum + (e.duration_minutes ?? 0), 0) ?? 0;

  const getMemberName = (userId: string) => {
    if (userId === user?.id) return user?.displayName || user?.username || '';
    const m = members?.find((m) => m.userId === userId);
    return m?.displayName || m?.username || userId.slice(0, 8);
  };

  return (
    <PageTransition>
      <div className="pb-8">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">{t`Timesheet`}</h1>
            <p className="text-muted-foreground mt-1 text-sm">{t`Track your working hours`}</p>
          </div>
          <div className="flex items-center gap-2">
            {/* Clock toggle */}
            <Button
              size="sm"
              onClick={handleClockToggle}
              disabled={clockIn.isPending || clockOut.isPending}
              className={cn(
                'gap-1.5',
                isClockedIn
                  ? 'bg-emerald-500 hover:bg-emerald-600 text-white'
                  : ''
              )}
            >
              <Clock size={14} weight="duotone" />
              {isClockedIn ? t`Clock Out` : t`Clock In`}
            </Button>
            {/* Export (admin) */}
            {isAdmin && (
              <div className="flex gap-1">
                <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => handleExport('month')}>
                  <Download size={12} />
                  {t`Month`}
                </Button>
                <Button variant="outline" size="sm" className="gap-1.5 text-xs hidden sm:flex" onClick={() => handleExport('6month')}>
                  <Download size={12} />
                  {t`6 Mo`}
                </Button>
                <Button variant="outline" size="sm" className="gap-1.5 text-xs hidden sm:flex" onClick={() => handleExport('year')}>
                  <Download size={12} />
                  {t`Year`}
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Summary bar */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="flex items-center gap-3 rounded-lg border border-border/30 px-4 py-3">
            <Clock size={16} weight="duotone" className={isClockedIn ? 'text-emerald-400' : 'text-muted-foreground'} />
            <div>
              <p className="text-lg font-bold tabular-nums">{formatMinutes(clockStatus?.todayMinutes ?? 0)}</p>
              <p className="text-[10px] text-muted-foreground/50">{t`Today`}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-lg border border-border/30 px-4 py-3">
            <Timer size={16} weight="duotone" className="text-primary" />
            <div>
              <p className="text-lg font-bold tabular-nums">{formatMinutes(totalMinutes)}</p>
              <p className="text-[10px] text-muted-foreground/50">
                {period === 'week' ? t`This Week` : t`This Month`}
              </p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-3 rounded-lg border border-border/30 px-4 py-3">
            <CalendarBlank size={16} weight="duotone" className="text-violet-400" />
            <div>
              <p className="text-lg font-bold tabular-nums">{entries?.length ?? 0}</p>
              <p className="text-[10px] text-muted-foreground/50">{t`Entries`}</p>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {/* Period tabs */}
          <div className="flex gap-1.5">
            {([
              { key: 'week' as Period, label: () => t`This Week` },
              { key: 'month' as Period, label: () => t`This Month` },
            ]).map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => setPeriod(p.key)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                  period === p.key
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                )}
              >
                {p.label()}
              </button>
            ))}
          </div>

          {/* Admin: member filter */}
          {isAdmin && members && members.length > 1 && (
            <select
              value={viewUserId || ''}
              onChange={(e) => setViewUserId(e.target.value || undefined)}
              className="h-8 rounded-lg border border-border/30 bg-transparent px-2 text-xs text-muted-foreground"
            >
              <option value="">{t`My entries`}</option>
              <option value="all">{t`All members`}</option>
            </select>
          )}
        </div>

        {/* Entries */}
        <div className="mt-4">
          {isLoading && (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 rounded-xl border border-border/50 px-4 py-3">
                  <div className="h-4 w-20 animate-pulse rounded bg-muted" />
                  <div className="h-4 w-16 animate-pulse rounded bg-muted flex-1" />
                  <div className="h-4 w-12 animate-pulse rounded bg-muted" />
                </div>
              ))}
            </div>
          )}

          {!isLoading && (!entries || entries.length === 0) && (
            <EmptyState
              icon={Timer}
              title={t`No time entries`}
              description={t`Clock in to start tracking your time.`}
              actionLabel={!isClockedIn ? t`Clock In` : undefined}
              onAction={!isClockedIn ? handleClockToggle : undefined}
            />
          )}

          {!isLoading && entries && entries.length > 0 && (
            <div className="space-y-4">
              {[...groupedEntries.entries()].map(([date, dayEntries = []]) => {
                const dayTotal = dayEntries.reduce((sum, e) => sum + (e.duration_minutes ?? 0), 0);
                return (
                  <div key={date}>
                    {/* Date header */}
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-muted-foreground">
                          {dayjs(date).format('ddd, MMM D')}
                        </span>
                        {dayjs(date).isToday() && (
                          <Badge variant="primary" className="text-[10px] px-1.5 py-0">{t`Today`}</Badge>
                        )}
                      </div>
                      <span className="text-xs font-medium tabular-nums text-muted-foreground/60">
                        {formatMinutes(dayTotal)}
                      </span>
                    </div>
                    {/* Entries */}
                    <div className="space-y-1.5">
                      {dayEntries.map((entry, index) => (
                        <motion.div
                          key={entry.id}
                          className={cn(
                            'flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm',
                            !entry.clock_out
                              ? 'border-emerald-500/20 bg-emerald-500/[0.03]'
                              : 'border-border/40'
                          )}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.03 }}
                        >
                          {/* Status dot */}
                          <span className={cn(
                            'h-2 w-2 rounded-full shrink-0',
                            !entry.clock_out ? 'bg-emerald-400 animate-pulse' : 'bg-muted-foreground/20'
                          )} />

                          {/* Time range */}
                          <span className="font-mono text-xs tabular-nums text-muted-foreground">
                            {dayjs(entry.clock_in).format('HH:mm')}
                            <span className="mx-1 text-muted-foreground/30">–</span>
                            {entry.clock_out
                              ? dayjs(entry.clock_out).format('HH:mm')
                              : <span className="text-emerald-400">{t`now`}</span>
                            }
                          </span>

                          {/* Duration */}
                          <span className="flex-1" />
                          {entry.duration_minutes != null && (
                            <span className="text-xs font-medium tabular-nums">
                              {formatMinutes(entry.duration_minutes)}
                            </span>
                          )}
                          {!entry.clock_out && (
                            <Badge variant="success" className="text-[10px] px-1.5 py-0">{t`Active`}</Badge>
                          )}

                          {/* Member name (admin all view) */}
                          {viewUserId === 'all' && (
                            <span className="text-xs text-muted-foreground/50 hidden sm:inline">
                              {getMemberName(entry.user_id)}
                            </span>
                          )}
                        </motion.div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
};

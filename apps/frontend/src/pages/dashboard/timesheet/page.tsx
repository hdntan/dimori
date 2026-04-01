import { useState } from 'react';

import { t } from '@lingui/macro';
import { CalendarBlank, CaretDown, Clock, Download, Play, Stop, Timer, TrendUp } from '@phosphor-icons/react';
import dayjs from 'dayjs';
import isToday from 'dayjs/plugin/isToday';
import { AnimatePresence, motion } from 'framer-motion';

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

type Period = 'week' | 'month';

function getDateRange(period: Period): { from: string; to: string } {
  const now = dayjs();
  const start = period === 'week' ? now.startOf('week') : now.startOf('month');
  return { from: start.toISOString(), to: now.endOf('day').toISOString() };
}

export const TimesheetPage = () => {
  const { user } = useAuthStore();
  const workspaceId = user?.workspaceId;
  const isAdmin = user?.workspaceRole === 'OWNER' || user?.workspaceRole === 'ADMIN';
  const addToast = useToastStore((s) => s.addToast);

  const [period, setPeriod] = useState<Period>('week');
  const [viewUserId, setViewUserId] = useState<string | undefined>(undefined);
  const [showExport, setShowExport] = useState(false);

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
    window.open(getExportUrl(workspaceId, exportPeriod), '_blank');
    setShowExport(false);
  };

  // Group entries by date
  const groupedEntries = new Map<string, typeof entries>();
  entries?.forEach((entry) => {
    const date = dayjs(entry.clock_in).format('YYYY-MM-DD');
    if (!groupedEntries.has(date)) groupedEntries.set(date, []);
    groupedEntries.get(date)!.push(entry);
  });

  const totalMinutes = entries?.reduce((sum, e) => sum + (e.duration_minutes ?? 0), 0) ?? 0;
  const uniqueDays = groupedEntries.size;
  const avgMinutesPerDay = uniqueDays > 0 ? Math.round(totalMinutes / uniqueDays) : 0;

  const getMemberName = (userId: string) => {
    if (userId === user?.id) return user?.displayName || user?.username || '';
    const m = members?.find((m) => m.userId === userId);
    return m?.displayName || m?.username || userId.slice(0, 8);
  };

  return (
    <PageTransition>
      <div className="pb-8">
        {/* Active Timer Banner — only when clocked in (Toggl-inspired) */}
        <AnimatePresence>
          {isClockedIn && clockStatus?.currentEntry && (
            <motion.div
              initial={{ opacity: 0, y: -20, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, y: -20, height: 0 }}
              className="mb-5"
            >
              <div className="flex items-center gap-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 sm:px-5 py-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/20 shrink-0">
                  <span className="h-3 w-3 rounded-full bg-emerald-400 animate-pulse shadow-lg shadow-emerald-400/30" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-emerald-300">{t`Currently working`}</p>
                  <p className="text-xs text-emerald-400/80 mt-0.5">
                    {t`Since`}{' '}
                    <span className="font-mono font-semibold">{dayjs(clockStatus.currentEntry.clock_in).format('HH:mm')}</span>
                    <span className="mx-2 text-emerald-400/30">|</span>
                    <span className="font-mono font-bold text-emerald-300">
                      {formatMinutes(clockStatus.todayMinutes)}
                    </span>
                    <span className="ml-1">{t`today`}</span>
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={handleClockToggle}
                  disabled={clockOut.isPending}
                  className="bg-emerald-500 hover:bg-emerald-600 text-white gap-1.5 shrink-0"
                >
                  <Stop size={12} weight="fill" />
                  {clockOut.isPending ? '...' : t`Clock Out`}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold">{t`Timesheet`}</h1>
            <p className="text-muted-foreground mt-0.5 text-sm">{t`Track your working hours`}</p>
          </div>
          <div className="flex items-center gap-2">
            {/* Clock In (only when NOT clocked in) */}
            {!isClockedIn && (
              <Button
                size="sm"
                onClick={handleClockToggle}
                disabled={clockIn.isPending}
                className="gap-1.5"
              >
                <Play size={12} weight="fill" />
                {clockIn.isPending ? '...' : t`Clock In`}
              </Button>
            )}
            {/* Export dropdown (admin) */}
            {isAdmin && (
              <div className="relative">
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 text-xs"
                  onClick={() => setShowExport(!showExport)}
                >
                  <Download size={12} />
                  {t`Export`}
                  <CaretDown size={10} className="opacity-50" />
                </Button>
                {showExport && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="absolute right-0 top-full mt-1 z-20 w-40 rounded-lg border border-border bg-background p-1 shadow-lg"
                  >
                    {[
                      { key: 'month', label: () => t`This Month` },
                      { key: '6month', label: () => t`Last 6 Months` },
                      { key: 'year', label: () => t`Last 12 Months` },
                    ].map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => handleExport(opt.key)}
                        className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                      >
                        <Download size={12} />
                        {opt.label()}
                      </button>
                    ))}
                  </motion.div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Summary Cards */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {/* Today — primary card, stands out */}
          <div className={cn(
            'rounded-xl border p-4 transition-colors',
            isClockedIn
              ? 'border-emerald-500/30 bg-emerald-500/[0.08]'
              : 'border-border'
          )}>
            <div className="flex items-center gap-2 mb-2">
              <div className={cn(
                'flex h-6 w-6 items-center justify-center rounded-md',
                isClockedIn ? 'bg-emerald-500/20' : 'bg-primary/10'
              )}>
                <Clock size={12} weight="bold" className={isClockedIn ? 'text-emerald-400' : 'text-primary'} />
              </div>
              <span className="text-xs font-semibold text-muted-foreground">{t`Today`}</span>
            </div>
            <p className="font-display text-2xl font-bold tabular-nums">{formatMinutes(clockStatus?.todayMinutes ?? 0)}</p>
          </div>

          {/* Week/Month total */}
          <div className="rounded-xl border border-border p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-500/10">
                <Timer size={12} weight="bold" className="text-blue-400" />
              </div>
              <span className="text-xs font-semibold text-muted-foreground">
                {period === 'week' ? t`This Week` : t`This Month`}
              </span>
            </div>
            <p className="font-display text-2xl font-bold tabular-nums">{formatMinutes(totalMinutes)}</p>
          </div>

          {/* Average per day */}
          <div className="rounded-xl border border-border p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-500/10">
                <TrendUp size={12} weight="bold" className="text-amber-400" />
              </div>
              <span className="text-xs font-semibold text-muted-foreground">{t`Avg / Day`}</span>
            </div>
            <p className="font-display text-2xl font-bold tabular-nums">{formatMinutes(avgMinutesPerDay)}</p>
          </div>

          {/* Days worked */}
          <div className="rounded-xl border border-border p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-violet-500/10">
                <CalendarBlank size={12} weight="bold" className="text-violet-400" />
              </div>
              <span className="text-xs font-semibold text-muted-foreground">{t`Days Worked`}</span>
            </div>
            <p className="font-display text-2xl font-bold tabular-nums">{uniqueDays}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="flex rounded-lg border border-border p-0.5">
            {([
              { key: 'week' as Period, label: () => t`This Week` },
              { key: 'month' as Period, label: () => t`This Month` },
            ]).map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => setPeriod(p.key)}
                className={cn(
                  'rounded-md px-3.5 py-1.5 text-xs font-semibold transition-all',
                  period === p.key
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {p.label()}
              </button>
            ))}
          </div>

          {isAdmin && members && members.length > 1 && (
            <select
              value={viewUserId || ''}
              onChange={(e) => setViewUserId(e.target.value || undefined)}
              className="h-8 rounded-lg border border-border bg-background px-3 text-xs font-medium"
            >
              <option value="">{t`My entries`}</option>
              <option value="all">{t`All members`}</option>
            </select>
          )}
        </div>

        {/* Entries */}
        <div className="mt-5">
          {isLoading && (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i}>
                  <div className="h-3 w-24 animate-pulse rounded bg-muted mb-2" />
                  <div className="space-y-1.5">
                    <div className="h-11 animate-pulse rounded-lg bg-muted/50" />
                    <div className="h-11 animate-pulse rounded-lg bg-muted/50" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {!isLoading && (!entries || entries.length === 0) && (
            <EmptyState
              icon={Timer}
              title={t`No time entries`}
              description={isClockedIn ? t`You're currently clocked in. Clock out to see your entry.` : t`Click "Clock In" to start tracking your time.`}
              actionLabel={!isClockedIn ? t`Clock In` : undefined}
              onAction={!isClockedIn ? handleClockToggle : undefined}
            />
          )}

          {!isLoading && entries && entries.length > 0 && (
            <div className="space-y-5">
              {[...groupedEntries.entries()].map(([date, dayEntries = []]) => {
                const dayTotal = dayEntries.reduce((sum, e) => sum + (e.duration_minutes ?? 0), 0);
                const isCurrentDay = dayjs(date).isToday();
                return (
                  <div key={date}>
                    {/* Date header */}
                    <div className="flex items-center gap-3 mb-2.5 sticky top-0 z-10 bg-background py-1.5">
                      <div className={cn(
                        'flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold',
                        isCurrentDay ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                      )}>
                        {dayjs(date).format('DD')}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-semibold">
                          {dayjs(date).format('dddd')}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {dayjs(date).format('MMMM D, YYYY')}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-sm font-bold tabular-nums">
                          {formatMinutes(dayTotal)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">{dayEntries.length} {dayEntries.length === 1 ? t`entry` : t`entries`}</p>
                      </div>
                    </div>

                    {/* Entries */}
                    <div className="space-y-1.5">
                      {dayEntries.map((entry, index) => {
                        const isActive = !entry.clock_out;
                        return (
                          <motion.div
                            key={entry.id}
                            className={cn(
                              'flex items-center gap-3 rounded-lg border px-4 py-3',
                              isActive
                                ? 'border-emerald-500/30 bg-emerald-500/[0.06]'
                                : 'border-border/50 hover:border-border transition-colors'
                            )}
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.04 }}
                          >
                            {/* Status indicator */}
                            <span className={cn(
                              'h-2.5 w-2.5 rounded-full shrink-0',
                              isActive ? 'bg-emerald-400 animate-pulse shadow-sm shadow-emerald-400/50' : 'bg-slate-500/20'
                            )} />

                            {/* Time range */}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-baseline gap-2">
                                <span className="font-mono text-sm font-semibold tabular-nums">
                                  {dayjs(entry.clock_in).format('HH:mm')}
                                </span>
                                <span className="text-muted-foreground text-sm">—</span>
                                {entry.clock_out ? (
                                  <span className="font-mono text-sm font-semibold tabular-nums">
                                    {dayjs(entry.clock_out).format('HH:mm')}
                                  </span>
                                ) : (
                                  <span className="text-sm font-semibold text-emerald-400">{t`now`}</span>
                                )}
                              </div>
                              {viewUserId === 'all' && (
                                <p className="text-xs text-muted-foreground mt-0.5">
                                  {getMemberName(entry.user_id)}
                                </p>
                              )}
                            </div>

                            {/* Duration — large and clear */}
                            {entry.duration_minutes != null ? (
                              <span className="font-mono text-sm font-bold tabular-nums">
                                {formatMinutes(entry.duration_minutes)}
                              </span>
                            ) : (
                              <Badge variant="success" className="text-[10px] px-2 py-0.5 font-semibold">{t`Live`}</Badge>
                            )}
                          </motion.div>
                        );
                      })}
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

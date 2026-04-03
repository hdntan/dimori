import { useEffect, useState } from 'react';

import { t } from '@lingui/macro';
import { CalendarBlank, CaretDown, CaretLeft, CaretRight, Clock, Download, Play, Stop, Timer, TrendUp, User } from '@phosphor-icons/react';
import dayjs from 'dayjs';
import isToday from 'dayjs/plugin/isToday';
import isoWeek from 'dayjs/plugin/isoWeek';
import relativeTime from 'dayjs/plugin/relativeTime';
import weekOfYear from 'dayjs/plugin/weekOfYear';
import { AnimatePresence, motion } from 'framer-motion';

dayjs.extend(isToday);
dayjs.extend(isoWeek);
dayjs.extend(relativeTime);
dayjs.extend(weekOfYear);

import { Badge } from '@frontend/components/Badge';
import { Button } from '@frontend/components/Button';
import { EmptyState } from '@frontend/components/EmptyState';
import { PageTransition } from '@frontend/components/PageTransition';
import { useClockIn, useClockOut, useClockStatus, useTimeEntries, useStaleSessions, formatMinutes, getCurrentPosition, isCrossMidnight, calculateBreakMinutes } from '@frontend/hooks/useTimeTracking';
import { useWorkspaceMembers } from '@frontend/hooks/useWorkspace';
import { getExportUrl } from '@frontend/services/time-tracking';
import { cn } from '@frontend/lib/utils';
import { useAuthStore } from '@frontend/stores/auth';
import { useToastStore } from '@frontend/stores/toast';
import type { TimeEntry } from '@frontend/types/time-tracking';

type Period = 'week' | 'month';

const TARGET_HOURS_PER_DAY = 8;

export const TimesheetPage = () => {
  const { user } = useAuthStore();
  const workspaceId = user?.workspaceId;
  const isAdmin = user?.workspaceRole === 'OWNER' || user?.workspaceRole === 'ADMIN';
  const addToast = useToastStore((s) => s.addToast);

  const [period, setPeriod] = useState<Period>('week');
  const [weekOffset, setWeekOffset] = useState(0); // 0 = current, -1 = last week, etc.
  const [monthOffset, setMonthOffset] = useState(0); // 0 = current month, -1 = last month
  const [viewUserId, setViewUserId] = useState<string>('all');
  const [showExport, setShowExport] = useState(false);
  const [collapsedDays, setCollapsedDays] = useState<Set<string>>(new Set());

  const { data: clockStatus } = useClockStatus(workspaceId);
  const clockIn = useClockIn();
  const clockOut = useClockOut();
  const { data: members } = useWorkspaceMembers(isAdmin ? workspaceId : undefined);
  const { data: staleSessions } = useStaleSessions(isAdmin ? workspaceId : undefined, isAdmin);
  const staleCount = staleSessions?.length ?? 0;

  // Compute date range
  const now = dayjs();
  let rangeStart: dayjs.Dayjs;
  let rangeEnd: dayjs.Dayjs;
  if (period === 'week') {
    rangeStart = now.add(weekOffset, 'week').startOf('isoWeek');
    rangeEnd = now.add(weekOffset, 'week').endOf('isoWeek');
    if (rangeEnd.isAfter(now)) rangeEnd = now.endOf('day');
  } else {
    rangeStart = now.add(monthOffset, 'month').startOf('month');
    rangeEnd = monthOffset === 0 ? now.endOf('day') : now.add(monthOffset, 'month').endOf('month');
  }

  const { data: entries, isLoading } = useTimeEntries(workspaceId, {
    from: rangeStart.toISOString(),
    to: rangeEnd.toISOString(),
    userId: isAdmin ? viewUserId : undefined,
  });

  const isClockedIn = !!clockStatus?.currentEntry;
  const isLongSession = isClockedIn && clockStatus?.todayMinutes && clockStatus.todayMinutes > 16 * 60;

  // Detect clock drift between client and server (#10 timezone travel)
  const clockDriftMinutes = clockStatus?.serverTime
    ? Math.abs(Date.now() - new Date(clockStatus.serverTime).getTime()) / 60000
    : 0;
  const hasClockDrift = clockDriftMinutes > 5; // More than 5 min drift is suspicious

  // Keyboard shortcut: Shift+C to toggle clock-in/out (members only)
  useEffect(() => {
    if (isAdmin) return;
    const handler = (e: KeyboardEvent) => {
      if (e.shiftKey && e.key === 'C' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        handleClockToggle();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  if (!workspaceId) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Timer size={48} weight="duotone" className="text-muted-foreground mb-4" />
        <h3 className="text-lg font-medium">{t`No workspace`}</h3>
        <p className="text-muted-foreground mt-1 text-sm">{t`Create a workspace first to track time.`}</p>
      </div>
    );
  }

  const [gpsLoading, setGpsLoading] = useState(false);
  const [lastToggleTime, setLastToggleTime] = useState(0);
  const [clockInNote, setClockInNote] = useState('');
  const [lastGpsAccuracy, setLastGpsAccuracy] = useState<number | null>(null);
  const [showClockOutConfirm, setShowClockOutConfirm] = useState(false);

  const handleClockToggle = async () => {
    // Debounce: prevent double-tap within 2 seconds (#8 double clock-in)
    const now = Date.now();
    if (now - lastToggleTime < 2000) return;
    setLastToggleTime(now);

    try {
      if (isClockedIn) {
        await clockOut.mutateAsync({ workspaceId });
        addToast(t`Clocked out`);
      } else {
        setGpsLoading(true);
        try {
          const pos = await getCurrentPosition();
          setLastGpsAccuracy(pos.accuracy ?? null);
          const clockedInEntry = await clockIn.mutateAsync({ workspaceId, latitude: pos.latitude, longitude: pos.longitude, notes: clockInNote || undefined, accuracy: pos.accuracy });
          setClockInNote('');
          const locationMsg = clockedInEntry?.clock_in_location_name
            ? ` at ${clockedInEntry.clock_in_location_name}`
            : '';
          addToast(t`Clocked in` + locationMsg);
        } finally {
          setGpsLoading(false);
        }
      }
    } catch (err: any) {
      const message = err?.message || t`Failed`;
      // Provide specific guidance for common errors
      if (message.includes('fetch') || message.includes('network') || message.includes('Network')) {
        addToast(t`Network error — please check your connection and try again`, 'error');
      } else if (message.includes('Location permission denied') || message.includes('permission')) {
        addToast(t`Location access required. Please enable it in browser settings and try again.`, 'error');
      } else if (message.includes('Location unavailable') || message.includes('timed out')) {
        addToast(t`Could not get your location. Please try again or move to an area with better GPS signal.`, 'error');
      } else if (message.includes('already clocked in') || message.includes('Already clocked in')) {
        addToast(t`You're already clocked in. Clock out first.`, 'error');
      } else if (message.includes('Not clocked in')) {
        addToast(t`You're not clocked in.`, 'error');
      } else if (message.includes('nearest office') || message.includes('allowed radius')) {
        addToast(message, 'error'); // Show the distance message directly
      } else if (message.includes('wait') && message.includes('seconds')) {
        addToast(message, 'error'); // Rate limit message
      } else if (message.includes('limit reached')) {
        addToast(message, 'error'); // Daily limit message
      } else {
        addToast(message, 'error');
      }
    }
  };

  const [exportLoading, setExportLoading] = useState(false);
  const handleExport = async (exportPeriod: string) => {
    setExportLoading(true);
    try {
      window.open(getExportUrl(workspaceId, exportPeriod), '_blank');
      addToast(t`Export started`);
    } catch (err: any) {
      addToast(err?.message || t`Export failed`, 'error');
    } finally {
      setExportLoading(false);
      setShowExport(false);
    }
  };

  const toggleDayCollapse = (date: string) => {
    setCollapsedDays((prev) => {
      const next = new Set(prev);
      if (next.has(date)) next.delete(date);
      else next.add(date);
      return next;
    });
  };

  // Group entries by date
  const groupedByDate = new Map<string, TimeEntry[]>();
  entries?.forEach((entry) => {
    const date = dayjs(entry.clock_in).format('YYYY-MM-DD');
    if (!groupedByDate.has(date)) groupedByDate.set(date, []);
    groupedByDate.get(date)!.push(entry);
  });

  // Group dates by week (for month view)
  const groupedByWeek = new Map<string, string[]>();
  [...groupedByDate.keys()].forEach((date) => {
    const weekKey = `W${dayjs(date).isoWeek()}`;
    if (!groupedByWeek.has(weekKey)) groupedByWeek.set(weekKey, []);
    groupedByWeek.get(weekKey)!.push(date);
  });

  // Include elapsed time for active (not yet clocked out) entries
  const totalMinutes = entries?.reduce((sum, e) => {
    if (e.duration_minutes != null) return sum + e.duration_minutes;
    if (!e.clock_out) {
      // Currently active — compute elapsed
      return sum + Math.max(Math.round((Date.now() - new Date(e.clock_in).getTime()) / 60000), 0);
    }
    return sum;
  }, 0) ?? 0;
  const uniqueDays = groupedByDate.size;
  const avgMinutesPerDay = uniqueDays > 0 ? Math.round(totalMinutes / uniqueDays) : 0;
  const expectedMinutes = uniqueDays * TARGET_HOURS_PER_DAY * 60;
  const totalOvertimeMinutes = Math.max(0, totalMinutes - expectedMinutes);

  const getMemberName = (userId: string) => {
    if (userId === user?.id) return user?.displayName || user?.username || '';
    const m = members?.find((m) => m.userId === userId);
    return m?.displayName || m?.username || userId.slice(0, 8);
  };

  const getDayMinutes = (dayEntries: TimeEntry[]) =>
    dayEntries.reduce((sum, e) => {
      if (e.duration_minutes != null) return sum + e.duration_minutes;
      if (!e.clock_out) return sum + Math.max(Math.round((Date.now() - new Date(e.clock_in).getTime()) / 60000), 0);
      return sum;
    }, 0);

  // Per-member summary (admin only)
  const memberSummaries = isAdmin && members && entries
    ? members.filter((m) => m.role === 'MEMBER').map((m) => {
        const memberEntries = entries.filter((e) => e.user_id === m.userId);
        const totalMins = memberEntries.reduce((sum, e) => {
          if (e.duration_minutes != null) return sum + e.duration_minutes;
          if (!e.clock_out) return sum + Math.max(Math.round((Date.now() - new Date(e.clock_in).getTime()) / 60000), 0);
          return sum;
        }, 0);
        const activeDays = new Set(memberEntries.map((e) => dayjs(e.clock_in).format('YYYY-MM-DD'))).size;
        const isWorking = memberEntries.some((e) => !e.clock_out);
        const lastEntry = memberEntries[0]; // already sorted desc
        // Flag members with abnormally long active sessions (#2 forgot clock-out)
        const activeEntry = memberEntries.find((e) => !e.clock_out);
        const activeMinutes = activeEntry
          ? Math.round((Date.now() - new Date(activeEntry.clock_in).getTime()) / 60000)
          : 0;
        const hasLongSession = activeMinutes > 16 * 60;
        return { ...m, totalMins, activeDays, isWorking, lastEntry, hasLongSession };
      }).sort((a, b) => b.totalMins - a.totalMins)
    : null;

  // Week label for navigation
  const weekLabel = period === 'week'
    ? weekOffset === 0
      ? t`This Week`
      : weekOffset === -1
        ? t`Last Week`
        : `${rangeStart.format('MMM D')} – ${rangeEnd.format('MMM D')}`
    : '';

  // Render a single day section
  const renderDay = (date: string, dayEntries: TimeEntry[]) => {
    const isCurrentDay = dayjs(date).isToday();
    const dayTotal = getDayMinutes(dayEntries);
    const isCollapsed = collapsedDays.has(date);
    const fillPct = Math.min((dayTotal / (TARGET_HOURS_PER_DAY * 60)) * 100, 100);
    const isOvertime = dayTotal > TARGET_HOURS_PER_DAY * 60;
    const overtimeMinutes = isOvertime ? dayTotal - TARGET_HOURS_PER_DAY * 60 : 0;
    const breakMinutes = calculateBreakMinutes(dayEntries);

    return (
      <div key={date}>
        {/* Day header — clickable to collapse */}
        <button
          type="button"
          onClick={() => toggleDayCollapse(date)}
          className="flex w-full items-center gap-3 mb-1.5 py-2 group text-left"
        >
          <div className={cn(
            'flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold shrink-0',
            isCurrentDay ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
          )}>
            {dayjs(date).format('DD')}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold">{dayjs(date).format('dddd')}</span>
              <span className="text-xs text-muted-foreground">{dayjs(date).format('MMM D')}</span>
            </div>
            {/* Hours bar */}
            <div className="mt-1 h-1.5 w-full max-w-[120px] rounded-full bg-muted/50 overflow-hidden">
              <div
                className={cn(
                  'h-full rounded-full transition-all',
                  fillPct >= 100 ? 'bg-emerald-400' : fillPct >= 50 ? 'bg-primary' : 'bg-amber-400'
                )}
                style={{ width: `${fillPct}%` }}
              />
            </div>
          </div>
          <div className="text-right shrink-0">
            <p className="font-mono text-sm font-bold tabular-nums">
              {formatMinutes(dayTotal)}
              {isOvertime && (
                <span className="ml-1 text-[10px] font-semibold text-amber-400">
                  +{formatMinutes(overtimeMinutes)} OT
                </span>
              )}
            </p>
            <p className="text-[10px] text-muted-foreground">
              {dayEntries.length} {dayEntries.length === 1 ? t`entry` : t`entries`}
              {breakMinutes > 0 && (
                <span className="ml-1 text-muted-foreground/50" title={t`Break time between entries`}>
                  {formatMinutes(breakMinutes)} {t`break`}
                </span>
              )}
              {dayEntries.length >= 3 && (
                <span className="ml-1 text-amber-400" title={t`Multiple shifts detected`}>
                  ({t`split shifts`})
                </span>
              )}
            </p>
          </div>
          <CaretDown
            size={14}
            className={cn(
              'text-muted-foreground/40 transition-transform shrink-0',
              isCollapsed ? '-rotate-90' : ''
            )}
          />
        </button>

        {/* Entries — collapsible */}
        <AnimatePresence initial={false}>
          {!isCollapsed && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="space-y-1.5 pl-12 pb-3">
                {dayEntries.map((entry, index) => {
                  const isActive = !entry.clock_out;
                  return (
                    <motion.div
                      key={entry.id}
                      className={cn(
                        'flex items-center gap-3 rounded-lg border px-4 py-2.5',
                        isActive
                          ? 'border-emerald-500/30 bg-emerald-500/[0.06]'
                          : 'border-border/50'
                      )}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.03 }}
                    >
                      <span className={cn(
                        'h-2 w-2 rounded-full shrink-0',
                        isActive ? 'bg-emerald-400 animate-pulse shadow-sm shadow-emerald-400/50' : 'bg-slate-500/20'
                      )} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-sm font-semibold tabular-nums">
                            {dayjs(entry.clock_in).format('HH:mm')}
                          </span>
                          <span className="text-muted-foreground text-xs">—</span>
                          {entry.clock_out ? (
                            <span className="font-mono text-sm font-semibold tabular-nums">
                              {dayjs(entry.clock_out).format('HH:mm')}
                              {isCrossMidnight(entry) && (
                                <span className="ml-1 text-[10px] font-normal text-amber-400" title={dayjs(entry.clock_out).format('MMM D')}>
                                  +1d
                                </span>
                              )}
                            </span>
                          ) : (
                            <span className="text-sm font-semibold text-emerald-400">{t`now`}</span>
                          )}
                        </div>
                        {(entry.clock_in_location_name || entry.notes) && (
                          <span className="text-[10px] text-muted-foreground/60 ml-2">
                            {entry.clock_in_location_name}
                            {entry.clock_in_location_name && entry.notes && ' · '}
                            {entry.notes}
                          </span>
                        )}
                        {isAdmin && viewUserId === 'all' && (
                          <p className="text-xs text-muted-foreground mt-0.5">{getMemberName(entry.user_id)}</p>
                        )}
                      </div>
                      {entry.duration_minutes != null ? (
                        <span className={cn(
                          'font-mono text-sm font-bold tabular-nums',
                          entry.duration_minutes > 16 * 60 && 'text-amber-400' // Flag long sessions (#2)
                        )}>
                          {formatMinutes(entry.duration_minutes)}
                        </span>
                      ) : (
                        <Badge variant="success" className="text-[10px] px-2 py-0.5 font-semibold">{t`Live`}</Badge>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  return (
    <PageTransition>
      <div className="pb-8">
        {/* Clock drift warning (#10 timezone travel) */}
        {hasClockDrift && (
          <div className="mb-3 flex items-center gap-2 rounded-lg border border-amber-500/20 bg-amber-500/5 px-4 py-2.5">
            <Clock size={14} weight="bold" className="text-amber-400 shrink-0" />
            <span className="text-xs text-amber-300">
              {t`Your device clock differs from the server by`} {Math.round(clockDriftMinutes)} {t`minutes. Times shown may be inaccurate.`}
            </span>
          </div>
        )}

        {/* Stale sessions alert — admin only */}
        {isAdmin && staleCount > 0 && (
          <div className="mb-3 flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/5 px-4 py-2.5">
            <Timer size={14} weight="bold" className="text-red-400 shrink-0" />
            <span className="text-xs font-semibold text-red-300">
              {staleCount} {staleCount === 1 ? t`stale session` : t`stale sessions`} {t`detected (open > 24h)`}
            </span>
          </div>
        )}

        {/* Active Timer Banner — members only */}
        <AnimatePresence>
          {!isAdmin && isClockedIn && clockStatus?.currentEntry && (
            <motion.div
              initial={{ opacity: 0, y: -20, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, y: -20, height: 0 }}
              className="mb-5"
            >
              <div className={cn(
                'flex items-center gap-4 rounded-xl border px-4 sm:px-5 py-4',
                isLongSession
                  ? 'border-amber-500/30 bg-amber-500/10'
                  : 'border-emerald-500/30 bg-emerald-500/10'
              )}>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/20 shrink-0">
                  <span className="h-3 w-3 rounded-full bg-emerald-400 animate-pulse shadow-lg shadow-emerald-400/30" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={cn('text-sm font-bold', isLongSession ? 'text-amber-300' : 'text-emerald-300')}>
                    {isLongSession ? t`Long session — did you forget to clock out?` : t`Currently working`}
                  </p>
                  <p className="text-xs text-emerald-400/80 mt-0.5">
                    {t`Since`}{' '}
                    <span className="font-mono font-semibold">{dayjs(clockStatus.currentEntry.clock_in).format('HH:mm')}</span>
                    <span className="mx-2 text-emerald-400/30">|</span>
                    <span className="font-mono font-bold text-emerald-300">{formatMinutes(clockStatus.todayMinutes)}</span>
                    <span className="ml-1">{t`today`}</span>
                    {clockStatus.currentEntry.clock_in_location_name && (
                      <>
                        <span className="mx-2 text-emerald-400/30">|</span>
                        <span className="text-emerald-400/60">{clockStatus.currentEntry.clock_in_location_name}</span>
                      </>
                    )}
                  </p>
                </div>
                {showClockOutConfirm ? (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      size="sm"
                      onClick={() => { setShowClockOutConfirm(false); handleClockToggle(); }}
                      disabled={clockOut.isPending}
                      className="bg-red-500 hover:bg-red-600 text-white text-xs px-2"
                    >
                      {clockOut.isPending ? '...' : t`Confirm`}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setShowClockOutConfirm(false)}
                      className="text-xs px-2"
                    >
                      {t`Cancel`}
                    </Button>
                  </div>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => setShowClockOutConfirm(true)}
                    disabled={clockOut.isPending}
                    className="bg-emerald-500 hover:bg-emerald-600 text-white gap-1.5 shrink-0"
                  >
                    <Stop size={12} weight="fill" />
                    {t`Clock Out`}
                  </Button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">{t`Timesheet`}</h1>
            <p className="text-muted-foreground mt-0.5 text-sm">
              {isAdmin ? t`Monitor team working hours` : t`Track your working hours`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {!isAdmin && !isClockedIn && (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={clockInNote}
                  onChange={(e) => setClockInNote(e.target.value.slice(0, 500))}
                  placeholder={t`Add a note (optional)`}
                  className="h-8 w-40 rounded-lg border border-border bg-background px-2.5 text-xs placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <Button size="sm" onClick={handleClockToggle} disabled={clockIn.isPending || gpsLoading} className="gap-1.5" title={t`Keyboard shortcut: Shift+C`} aria-label={t`Clock in to start tracking your work time`}>
                  <Play size={12} weight="fill" />
                  {gpsLoading ? t`Getting location...` : clockIn.isPending ? '...' : t`Clock In`}
                </Button>
              </div>
            )}
            {isAdmin && (
              <div className="relative">
                <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => setShowExport(!showExport)} disabled={exportLoading}>
                  <Download size={12} className={exportLoading ? 'animate-pulse' : ''} />
                  {exportLoading ? t`Exporting...` : t`Export`}
                  {!exportLoading && <CaretDown size={10} className="opacity-50" />}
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
                        className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs hover:bg-muted transition-colors"
                      >
                        <Download size={12} className="text-muted-foreground" />
                        {opt.label()}
                      </button>
                    ))}
                  </motion.div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Summary Cards — different for admin vs member */}
        {isAdmin && viewUserId === 'all' ? (
          /* ADMIN: Team-level stats */
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-border p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-500/10">
                  <User size={12} weight="bold" className="text-emerald-400" />
                </div>
                <span className="text-xs font-semibold text-muted-foreground">{t`Working Now`}</span>
              </div>
              <p className="font-display text-2xl font-bold tabular-nums">
                {memberSummaries?.filter((m) => m.isWorking).length ?? 0}
              </p>
            </div>
            <div className="rounded-xl border border-border p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-500/10">
                  <Timer size={12} weight="bold" className="text-blue-400" />
                </div>
                <span className="text-xs font-semibold text-muted-foreground">{t`Team Total`}</span>
              </div>
              <p className="font-display text-2xl font-bold tabular-nums">{formatMinutes(totalMinutes)}</p>
            </div>
            <div className="rounded-xl border border-border p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-500/10">
                  <TrendUp size={12} weight="bold" className="text-amber-400" />
                </div>
                <span className="text-xs font-semibold text-muted-foreground">{t`Avg / Member`}</span>
              </div>
              <p className="font-display text-2xl font-bold tabular-nums">
                {formatMinutes(memberSummaries && memberSummaries.length > 0 ? Math.round(totalMinutes / memberSummaries.length) : 0)}
              </p>
            </div>
            <div className="rounded-xl border border-border p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-md bg-violet-500/10">
                  <CalendarBlank size={12} weight="bold" className="text-violet-400" />
                </div>
                <span className="text-xs font-semibold text-muted-foreground">{t`Members`}</span>
              </div>
              <p className="font-display text-2xl font-bold tabular-nums">{memberSummaries?.length ?? 0}</p>
            </div>
          </div>
        ) : isAdmin && viewUserId !== 'all' ? (
          /* ADMIN viewing specific member: show that member's stats */
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(() => {
              const selectedMember = memberSummaries?.find((m) => m.userId === viewUserId);
              const memberEntries = entries?.filter((e) => e.user_id === viewUserId) ?? [];
              const memberTotal = memberEntries.reduce((sum, e) => {
                if (e.duration_minutes != null) return sum + e.duration_minutes;
                if (!e.clock_out) return sum + Math.max(Math.round((Date.now() - new Date(e.clock_in).getTime()) / 60000), 0);
                return sum;
              }, 0);
              const memberDays = new Set(memberEntries.map((e) => dayjs(e.clock_in).format('YYYY-MM-DD'))).size;
              const memberAvg = memberDays > 0 ? Math.round(memberTotal / memberDays) : 0;
              return (
                <>
                  <div className={cn(
                    'rounded-xl border p-4',
                    selectedMember?.isWorking ? 'border-emerald-500/30 bg-emerald-500/[0.08]' : 'border-border'
                  )}>
                    <div className="flex items-center gap-2 mb-2">
                      <div className={cn('flex h-6 w-6 items-center justify-center rounded-md', selectedMember?.isWorking ? 'bg-emerald-500/20' : 'bg-primary/10')}>
                        <Clock size={12} weight="bold" className={selectedMember?.isWorking ? 'text-emerald-400' : 'text-primary'} />
                      </div>
                      <span className="text-xs font-semibold text-muted-foreground">{t`Status`}</span>
                    </div>
                    <p className="font-display text-lg font-bold">
                      {selectedMember?.isWorking ? (
                        <span className="text-emerald-400">{t`Working`}</span>
                      ) : (
                        <span className="text-muted-foreground">{t`Off`}</span>
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-500/10">
                        <Timer size={12} weight="bold" className="text-blue-400" />
                      </div>
                      <span className="text-xs font-semibold text-muted-foreground">
                        {period === 'week' ? t`This Week` : t`This Month`}
                      </span>
                    </div>
                    <p className="font-display text-2xl font-bold tabular-nums">{formatMinutes(memberTotal)}</p>
                  </div>
                  <div className="rounded-xl border border-border p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-500/10">
                        <TrendUp size={12} weight="bold" className="text-amber-400" />
                      </div>
                      <span className="text-xs font-semibold text-muted-foreground">{t`Avg / Day`}</span>
                    </div>
                    <p className="font-display text-2xl font-bold tabular-nums">{formatMinutes(memberAvg)}</p>
                  </div>
                  <div className="rounded-xl border border-border p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="flex h-6 w-6 items-center justify-center rounded-md bg-violet-500/10">
                        <CalendarBlank size={12} weight="bold" className="text-violet-400" />
                      </div>
                      <span className="text-xs font-semibold text-muted-foreground">{t`Days Worked`}</span>
                    </div>
                    <p className="font-display text-2xl font-bold tabular-nums">{memberDays}</p>
                  </div>
                </>
              );
            })()}
          </div>
        ) : (
          /* MEMBER: Personal stats */
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className={cn(
              'rounded-xl border p-4 transition-colors',
              isClockedIn ? 'border-emerald-500/30 bg-emerald-500/[0.08]' : 'border-border'
            )}>
              <div className="flex items-center gap-2 mb-2">
                <div className={cn('flex h-6 w-6 items-center justify-center rounded-md', isClockedIn ? 'bg-emerald-500/20' : 'bg-primary/10')}>
                  <Clock size={12} weight="bold" className={isClockedIn ? 'text-emerald-400' : 'text-primary'} />
                </div>
                <span className="text-xs font-semibold text-muted-foreground">{t`Today`}</span>
              </div>
              <p className="font-display text-2xl font-bold tabular-nums">{formatMinutes(clockStatus?.todayMinutes ?? 0)}</p>
            </div>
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
            <div className="rounded-xl border border-border p-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-500/10">
                  <TrendUp size={12} weight="bold" className="text-amber-400" />
                </div>
                <span className="text-xs font-semibold text-muted-foreground">{t`Avg / Day`}</span>
              </div>
              <p className="font-display text-2xl font-bold tabular-nums">{formatMinutes(avgMinutesPerDay)}</p>
            </div>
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
        )}

        {/* Team Overview — admin only, when viewing all members */}
        {isAdmin && memberSummaries && viewUserId === 'all' && (
          <div className="mt-5">
            {/* Header with working/off filter */}
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold">
                {t`Team`}
                <span className="ml-2 text-muted-foreground font-normal">
                  {memberSummaries.length} {t`members`}
                </span>
              </h2>
              <div className="flex items-center gap-1.5">
                <span className={cn(
                  'h-2 w-2 rounded-full bg-emerald-400',
                  memberSummaries.some((m) => m.isWorking) ? 'animate-pulse' : 'opacity-30'
                )} />
                <span className="text-xs text-muted-foreground">
                  {memberSummaries.filter((m) => m.isWorking).length} {t`working`}
                </span>
              </div>
            </div>

            {memberSummaries.length === 0 ? (
              <div className="rounded-lg border border-border/50 p-8 text-center">
                <User size={24} className="text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-xs text-muted-foreground">{t`No team members yet`}</p>
                <p className="text-[10px] text-muted-foreground/50 mt-1">
                  {t`Invite members to your workspace to start tracking their time.`}
                </p>
              </div>
            ) : (
              /* Table-style list — scales well for 10+ members */
              <div className="rounded-xl border border-border overflow-hidden">
                {/* Table header */}
                <div className="flex items-center gap-3 px-4 py-2 bg-muted/30 border-b border-border/50 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <span className="w-10" />
                  <span className="flex-1">{t`Member`}</span>
                  <span className="w-16 text-right hidden sm:block">{t`Hours`}</span>
                  <span className="w-12 text-right hidden sm:block">{t`Days`}</span>
                  <span className="w-20 text-right">{t`Status`}</span>
                </div>
                {/* Rows */}
                {memberSummaries.map((m, index) => {
                  const fillPct = Math.min((m.totalMins / (TARGET_HOURS_PER_DAY * 60 * Math.max(m.activeDays, 1))) * 100, 100);
                  return (
                    <motion.button
                      key={m.userId}
                      type="button"
                      onClick={() => setViewUserId(m.userId)}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: index * 0.03 }}
                      className={cn(
                        'flex w-full items-center gap-3 px-4 py-3 text-left transition-all hover:bg-muted/30',
                        index < memberSummaries.length - 1 && 'border-b border-border/30'
                      )}
                    >
                      {/* Avatar */}
                      <div className="relative shrink-0">
                        <div className={cn(
                          'flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold',
                          m.isWorking ? 'bg-emerald-500/15 text-emerald-400' : 'bg-muted text-muted-foreground'
                        )}>
                          {(m.displayName || m.username)[0].toUpperCase()}
                        </div>
                        {m.isWorking && (
                          <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border-[1.5px] border-background bg-emerald-400" />
                        )}
                      </div>

                      {/* Name + hours bar */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate">{m.displayName || m.username}</p>
                        <div className="mt-1 h-1 w-full max-w-[100px] rounded-full bg-muted/50 overflow-hidden">
                          <div
                            className={cn(
                              'h-full rounded-full transition-all',
                              fillPct >= 100 ? 'bg-emerald-400' : fillPct >= 50 ? 'bg-primary' : 'bg-amber-400'
                            )}
                            style={{ width: `${Math.max(fillPct, 2)}%` }}
                          />
                        </div>
                      </div>

                      {/* Hours */}
                      <span className="w-16 text-right font-mono text-xs font-bold tabular-nums hidden sm:block">
                        {formatMinutes(m.totalMins)}
                      </span>

                      {/* Days */}
                      <span className="w-12 text-right text-xs font-medium tabular-nums text-muted-foreground hidden sm:block">
                        {m.activeDays}d
                      </span>

                      {/* Last activity */}
                      {m.lastEntry && !m.isWorking && (
                        <span className="w-20 text-right text-[10px] text-muted-foreground/50 tabular-nums hidden lg:block" title={dayjs(m.lastEntry.clock_out || m.lastEntry.clock_in).format('YYYY-MM-DD HH:mm')}>
                          {dayjs(m.lastEntry.clock_out || m.lastEntry.clock_in).fromNow()}
                        </span>
                      )}

                      {/* Status */}
                      <div className="w-20 flex justify-end">
                        {m.isWorking && m.hasLongSession ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-md" title={t`Session over 16 hours — may have forgotten to clock out`}>
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
                            {t`Long`}
                          </span>
                        ) : m.isWorking ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            {t`Working`}
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium text-muted-foreground/50">{t`Off`}</span>
                        )}
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Selected member header — when viewing specific member */}
        {isAdmin && viewUserId !== 'all' && members && (() => {
          const selectedMember = members.find((m) => m.userId === viewUserId);
          const memberData = memberSummaries?.find((m) => m.userId === viewUserId);
          if (!selectedMember) return null;
          return (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-5 flex items-center gap-4 rounded-xl border border-border/50 p-4"
            >
              <button
                type="button"
                onClick={() => setViewUserId('all')}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
              >
                <CaretLeft size={16} />
              </button>
              <div className="relative shrink-0">
                <div className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold',
                  memberData?.isWorking ? 'bg-emerald-500/15 text-emerald-400' : 'bg-muted text-muted-foreground'
                )}>
                  {(selectedMember.displayName || selectedMember.username)[0].toUpperCase()}
                </div>
                {memberData?.isWorking && (
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-emerald-400 animate-pulse" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate">{selectedMember.displayName || selectedMember.username}</p>
                <p className="text-xs text-muted-foreground">@{selectedMember.username}</p>
              </div>
              {memberData?.isWorking && (
                <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-md">{t`Working`}</span>
              )}
              {/* Quick switch to other members */}
              <select
                value={viewUserId}
                onChange={(e) => setViewUserId(e.target.value)}
                className="h-8 rounded-lg border border-border bg-background px-2 text-xs font-medium hidden sm:block"
              >
                {memberSummaries?.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.displayName || m.username}
                  </option>
                ))}
              </select>
            </motion.div>
          );
        })()}

        {/* Filters + Week Navigation */}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="flex rounded-lg border border-border p-0.5">
            {([
              { key: 'week' as Period, label: () => t`Week` },
              { key: 'month' as Period, label: () => t`Month` },
            ]).map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => { setPeriod(p.key); setWeekOffset(0); }}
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

          {/* Admin member filter */}
          {isAdmin && members && (
            <select
              value={viewUserId}
              onChange={(e) => setViewUserId(e.target.value)}
              className="h-8 rounded-lg border border-border bg-background px-2 text-xs font-medium"
            >
              <option value="all">{t`All Members`}</option>
              {members.filter((m) => m.role === 'MEMBER').map((m) => (
                <option key={m.userId} value={m.userId}>
                  {m.displayName || m.username}
                </option>
              ))}
            </select>
          )}

          {/* Period navigation */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => period === 'week' ? setWeekOffset((o) => o - 1) : setMonthOffset((o) => o - 1)}
              className="flex h-7 w-7 items-center justify-center rounded-md border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              <CaretLeft size={14} />
            </button>
            <span className="px-2 text-xs font-semibold min-w-[120px] text-center">
              {period === 'week' ? weekLabel : (
                monthOffset === 0 ? t`This Month` : now.add(monthOffset, 'month').format('MMM YYYY')
              )}
              {totalMinutes > 0 && (
                <span className="ml-1.5 font-mono text-muted-foreground font-normal">
                  ({formatMinutes(totalMinutes)})
                </span>
              )}
            </span>
            <button
              type="button"
              onClick={() => period === 'week' ? setWeekOffset((o) => Math.min(o + 1, 0)) : setMonthOffset((o) => Math.min(o + 1, 0))}
              disabled={period === 'week' ? weekOffset >= 0 : monthOffset >= 0}
              className="flex h-7 w-7 items-center justify-center rounded-md border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <CaretRight size={14} />
            </button>
            {((period === 'week' && weekOffset !== 0) || (period === 'month' && monthOffset !== 0)) && (
              <button
                type="button"
                onClick={() => { setWeekOffset(0); setMonthOffset(0); }}
                className="ml-1 text-[10px] font-medium text-primary hover:underline"
              >
                {t`Today`}
              </button>
            )}
          </div>

        </div>

        {/* Entries */}
        <div className="mt-5">
          {isLoading && (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 py-2">
                  <div className="h-9 w-9 animate-pulse rounded-lg bg-muted" />
                  <div className="flex-1 space-y-1">
                    <div className="h-4 w-24 animate-pulse rounded bg-muted" />
                    <div className="h-1.5 w-20 animate-pulse rounded-full bg-muted" />
                  </div>
                  <div className="h-5 w-12 animate-pulse rounded bg-muted" />
                </div>
              ))}
            </div>
          )}

          {!isLoading && (!entries || entries.length === 0) && (
            <EmptyState
              icon={Timer}
              title={t`No time entries`}
              description={
                isAdmin && viewUserId === 'all'
                  ? t`No team activity for this period. Team members will appear once they clock in.`
                  : isAdmin && viewUserId !== 'all'
                    ? t`This member has no entries for this period.`
                    : weekOffset !== 0
                      ? t`No entries for this week. Navigate to the current week to see today's activity.`
                      : isClockedIn
                        ? t`You're currently clocked in. Clock out to see your entry.`
                        : t`Click "Clock In" to start tracking your time.`
              }
              actionLabel={!isAdmin && !isClockedIn && weekOffset === 0 ? t`Clock In` : undefined}
              onAction={!isAdmin && !isClockedIn && weekOffset === 0 ? handleClockToggle : undefined}
            />
          )}

          {/* Period overtime summary */}
          {!isLoading && entries && entries.length > 0 && totalOvertimeMinutes > 0 && (
            <div className="mb-3 flex items-center gap-2 rounded-lg border border-amber-500/20 bg-amber-500/5 px-4 py-2.5">
              <TrendUp size={14} weight="bold" className="text-amber-400 shrink-0" />
              <span className="text-xs font-semibold text-amber-300">
                {t`Period overtime`}: {formatMinutes(totalOvertimeMinutes)}
              </span>
              <span className="text-[10px] text-muted-foreground ml-auto">
                {t`Based on`} {TARGET_HOURS_PER_DAY}h/{t`day`} x {uniqueDays} {t`days`} = {formatMinutes(expectedMinutes)} {t`expected`}
              </span>
            </div>
          )}

          {!isLoading && entries && entries.length > 0 && (
            <div className="space-y-1">
              {period === 'month' ? (
                // Month view: group by week with week separators
                [...groupedByWeek.entries()].map(([weekKey, dates]) => {
                  const weekEntries = dates.flatMap((d) => groupedByDate.get(d) || []);
                  const weekTotal = weekEntries.reduce((sum, e) => sum + (e.duration_minutes ?? 0), 0);
                  return (
                    <div key={weekKey} className="mb-4">
                      {/* Week separator */}
                      <div className="flex items-center gap-3 mb-3 mt-2">
                        <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{weekKey}</span>
                        <div className="flex-1 h-px bg-border" />
                        <span className="font-mono text-xs font-bold tabular-nums">{formatMinutes(weekTotal)}</span>
                      </div>
                      {dates.sort().reverse().map((date) => renderDay(date, groupedByDate.get(date) || []))}
                    </div>
                  );
                })
              ) : (
                // Week view: flat list of days
                [...groupedByDate.entries()]
                  .sort(([a], [b]) => b.localeCompare(a))
                  .map(([date, dayEntries]) => renderDay(date, dayEntries))
              )}
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
};

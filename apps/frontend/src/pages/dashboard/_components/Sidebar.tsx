import { useState } from 'react';

import { t } from '@lingui/macro';
import { BriefcaseIcon, Clock, ClockCounterClockwise, Desktop, GearIcon, Globe, MagnifyingGlass, Timer, UsersThree } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { Link, useLocation } from 'react-router';

import { Copyright } from '@frontend/components/Copyright';
import { Separator } from '@frontend/components/Separator';
import { useAuth } from '@frontend/hooks/useAuth';
import { useClockIn, useClockOut, useClockStatus, formatMinutes, getCurrentPosition } from '@frontend/hooks/useTimeTracking';
import { useToastStore } from '@frontend/stores/toast';
import { cn } from '@frontend/lib/utils';
import { useAuthStore } from '@frontend/stores/auth';

type Props = {
  setOpen?: (open: boolean) => void;
};

const navItems = [
  { path: '/dashboard/search', label: () => t`Search`, icon: MagnifyingGlass, shortcut: '⇧F', roles: null as string[] | null },
  { path: '/dashboard/projects', label: () => t`Projects`, icon: BriefcaseIcon, shortcut: '⇧P', roles: null as string[] | null },
  { path: '/dashboard/servers', label: () => t`Servers`, icon: Desktop, shortcut: '⇧V', roles: null as string[] | null },
  { path: '/dashboard/domains', label: () => t`Domains`, icon: Globe, shortcut: '⇧D', roles: null as string[] | null },
  { path: '/dashboard/timesheet', label: () => t`Timesheet`, icon: Timer, shortcut: '⇧K', roles: null as string[] | null },
  { path: '/dashboard/team', label: () => t`Team`, icon: UsersThree, shortcut: '⇧T', roles: ['OWNER', 'ADMIN'] },
  { path: '/dashboard/activity', label: () => t`Activity`, icon: ClockCounterClockwise, shortcut: '⇧L', roles: ['OWNER', 'ADMIN'] },
  { path: '/dashboard/settings', label: () => t`Settings`, icon: GearIcon, shortcut: '⇧S', roles: null as string[] | null },
];

export const Sidebar = ({ setOpen }: Props) => {
  const location = useLocation();
  const { user, logout } = useAuth();
  const workspaceId = useAuthStore((s) => s.user?.workspaceId);
  const { data: clockStatus } = useClockStatus(workspaceId);
  const clockIn = useClockIn();
  const clockOut = useClockOut();
  const addToast = useToastStore((s) => s.addToast);
  const [gpsLoading, setGpsLoading] = useState(false);

  const isClockedIn = !!clockStatus?.currentEntry;

  const handleClockToggle = async () => {
    if (!workspaceId) return;
    if (isClockedIn) {
      await clockOut.mutateAsync({ workspaceId });
    } else {
      // Get GPS before clock-in
      setGpsLoading(true);
      try {
        const pos = await getCurrentPosition();
        await clockIn.mutateAsync({ workspaceId, latitude: pos.latitude, longitude: pos.longitude });
      } catch (err: any) {
        addToast(err?.message || 'Clock in failed', 'error');
      } finally {
        setGpsLoading(false);
      }
    }
  };

  return (
    <div className="border-border bg-background flex h-full w-full flex-col border-r p-4">
      <Link
        to="/dashboard"
        onClick={() => setOpen?.(false)}
        className="group flex items-center gap-2"
      >
        <div className="bg-primary flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold text-white transition-transform group-hover:scale-110">
          D
        </div>
        <span className="font-display text-base font-bold tracking-tight">Dimori</span>
      </Link>

      <Separator className="my-4" />

      <nav className="flex flex-1 flex-col gap-y-1">
        {navItems
          .filter((item) => !item.roles || (user?.workspaceRole && item.roles.includes(user.workspaceRole)))
          .map((item) => {
          const isActive = location.pathname.startsWith(item.path) ||
            (item.path === '/dashboard/projects' && location.pathname === '/dashboard');
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setOpen?.(false)}
              className={cn(
                'relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200',
                isActive
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="sidebar-active"
                  className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-primary shadow-[0_0_8px] shadow-primary/50"
                  transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                />
              )}
              <item.icon size={18} weight={isActive ? 'duotone' : 'regular'} />
              <span className="flex-1">{item.label()}</span>
              {!isActive && (
                <span className="text-muted-foreground/40 text-[10px] font-normal">{item.shortcut}</span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3">
        {/* Clock In/Out Widget — only for non-admin members */}
        {user?.workspaceRole !== 'OWNER' && user?.workspaceRole !== 'ADMIN' && (
          <div className={cn(
            'rounded-xl p-3 transition-all duration-300',
            isClockedIn
              ? 'bg-emerald-500/[0.06] ring-1 ring-emerald-500/20'
              : 'bg-muted/30'
          )}>
            {/* Status + Timer */}
            <div className="flex items-center gap-2 px-1 mb-2">
              <span className={cn(
                'h-1.5 w-1.5 rounded-full',
                isClockedIn ? 'bg-emerald-400 animate-pulse' : 'bg-muted-foreground/20'
              )} />
              <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/50">
                {isClockedIn ? t`Working` : t`Off Clock`}
              </span>
              <span className="ml-auto font-mono text-xs font-semibold tabular-nums text-muted-foreground/70">
                {formatMinutes(clockStatus?.todayMinutes ?? 0)}
              </span>
            </div>

            {/* Clock-in time (when active) */}
            {isClockedIn && clockStatus?.currentEntry && (
              <div className="flex items-center gap-1.5 px-1 mb-2.5">
                <span className="text-[10px] text-emerald-400/50">{t`Since`}</span>
                <span className="font-mono text-[11px] font-medium text-emerald-400/80">
                  {new Date(clockStatus.currentEntry.clock_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            )}

            {/* Toggle button */}
            <button
              type="button"
              onClick={handleClockToggle}
              disabled={clockIn.isPending || clockOut.isPending || gpsLoading}
              className={cn(
                'flex w-full items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition-all duration-200',
                isClockedIn
                  ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 active:scale-[0.98]'
                  : 'bg-primary/10 text-primary hover:bg-primary/20 active:scale-[0.98]'
              )}
            >
              <Clock size={14} weight="bold" />
              {gpsLoading
                ? t`Getting location...`
                : clockIn.isPending || clockOut.isPending
                  ? '...'
                  : isClockedIn
                    ? t`Clock Out`
                    : t`Clock In`}
            </button>
          </div>
        )}

        <Separator />
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="relative">
              <div className="bg-primary/10 text-primary flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold">
                {(user?.displayName || user?.username || '?')[0].toUpperCase()}
              </div>
              {isClockedIn && user?.workspaceRole !== 'OWNER' && user?.workspaceRole !== 'ADMIN' && (
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-emerald-400" />
              )}
            </div>
            <span className="text-sm font-medium">{user?.displayName || user?.username}</span>
          </div>
          <button
            type="button"
            onClick={logout}
            className="text-muted-foreground hover:text-foreground text-xs transition-colors"
          >
            {t`Logout`}
          </button>
        </div>
        <Copyright />
      </div>
    </div>
  );
};

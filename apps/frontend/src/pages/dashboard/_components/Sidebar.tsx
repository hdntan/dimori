import { useState } from 'react';

import { t } from '@lingui/macro';
import { BriefcaseIcon, Clock, ClockCounterClockwise, Desktop, GearIcon, Globe, MagnifyingGlass, Play, Stop, Timer, UsersThree } from '@phosphor-icons/react';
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

const mainNavItems = [
  { path: '/dashboard/search', label: () => t`Search`, icon: MagnifyingGlass, shortcut: '⇧F' },
  { path: '/dashboard/projects', label: () => t`Projects`, icon: BriefcaseIcon, shortcut: '⇧P' },
  { path: '/dashboard/servers', label: () => t`Servers`, icon: Desktop, shortcut: '⇧V' },
  { path: '/dashboard/domains', label: () => t`Domains`, icon: Globe, shortcut: '⇧D' },
  { path: '/dashboard/timesheet', label: () => t`Timesheet`, icon: Timer, shortcut: '⇧K' },
];

const adminNavItems = [
  { path: '/dashboard/team', label: () => t`Team`, icon: UsersThree, shortcut: '⇧T' },
  { path: '/dashboard/activity', label: () => t`Activity`, icon: ClockCounterClockwise, shortcut: '⇧L' },
];

const bottomNavItems = [
  { path: '/dashboard/settings', label: () => t`Settings`, icon: GearIcon, shortcut: '⇧S' },
];

export const Sidebar = ({ setOpen }: Props) => {
  const location = useLocation();
  const { user, logout } = useAuth();
  const workspaceId = useAuthStore((s) => s.user?.workspaceId);
  const { data: clockStatus, isError: clockStatusError } = useClockStatus(workspaceId);
  const clockIn = useClockIn();
  const clockOut = useClockOut();
  const addToast = useToastStore((s) => s.addToast);
  const [gpsLoading, setGpsLoading] = useState(false);

  const isClockedIn = !!clockStatus?.currentEntry;
  const isAdmin = user?.workspaceRole === 'OWNER' || user?.workspaceRole === 'ADMIN';
  const isMember = !isAdmin;

  const handleClockToggle = async () => {
    if (!workspaceId) return;
    if (isClockedIn) {
      await clockOut.mutateAsync({ workspaceId });
    } else {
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

  const isLoading = clockIn.isPending || clockOut.isPending || gpsLoading;

  const renderNavItem = (item: { path: string; label: () => string; icon: any; shortcut: string }) => {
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
  };

  return (
    <div className="border-border bg-background flex h-full w-full flex-col border-r p-4">
      {/* Logo */}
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

      {/* Main nav */}
      <nav className="flex flex-1 flex-col gap-y-0.5">
        {mainNavItems.map(renderNavItem)}

        {/* Admin section */}
        {isAdmin && (
          <>
            <div className="mt-3 mb-1 px-3">
              <span className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground/40">{t`Admin`}</span>
            </div>
            {adminNavItems.map(renderNavItem)}
          </>
        )}

        {/* Spacer */}
        <div className="flex-1" />

        {/* Settings at bottom of nav */}
        <div className="mt-1 border-t border-border/30 pt-1">
          {bottomNavItems.map(renderNavItem)}
        </div>
      </nav>

      {/* Bottom section */}
      <div className="mt-3 space-y-3">
        {/* Clock widget — members only */}
        {isMember && (
          <button
            type="button"
            onClick={handleClockToggle}
            disabled={isLoading}
            className={cn(
              'flex w-full items-center gap-3 rounded-xl p-3 text-left transition-all duration-200',
              isClockedIn
                ? 'bg-emerald-500/[0.08] ring-1 ring-emerald-500/20 hover:bg-emerald-500/[0.12]'
                : 'bg-muted/30 hover:bg-muted/50'
            )}
          >
            {/* Icon */}
            <div className={cn(
              'flex h-8 w-8 items-center justify-center rounded-lg shrink-0',
              isClockedIn ? 'bg-emerald-500/20' : 'bg-primary/10'
            )}>
              {isClockedIn ? (
                <Stop size={14} weight="fill" className="text-emerald-400" />
              ) : (
                <Play size={14} weight="fill" className="text-primary" />
              )}
            </div>

            {/* Text */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <span className={cn(
                  'text-xs font-semibold',
                  isClockedIn ? 'text-emerald-300' : 'text-foreground'
                )}>
                  {isLoading
                    ? gpsLoading ? t`Locating...` : '...'
                    : isClockedIn ? t`Clock Out` : t`Clock In`}
                </span>
                {isClockedIn && (
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                )}
              </div>
              {isClockedIn && clockStatus?.currentEntry ? (
                <span className="text-[10px] text-emerald-400/60">
                  {new Date(clockStatus.currentEntry.clock_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  {' · '}
                  <span className="font-mono font-semibold text-emerald-400/80">
                    {formatMinutes(clockStatus.todayMinutes)}
                  </span>
                </span>
              ) : (
                <span className="text-[10px] text-muted-foreground/40">
                  {t`Today`}: {formatMinutes(clockStatus?.todayMinutes ?? 0)}
                </span>
              )}
            </div>
          </button>
        )}

        <Separator />

        {/* User */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <div className="relative shrink-0">
              <div className="bg-primary/10 text-primary flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold">
                {(user?.displayName || user?.username || '?')[0].toUpperCase()}
              </div>
              {isClockedIn && isMember && (
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-emerald-400" />
              )}
            </div>
            <span className="text-sm font-medium truncate">{user?.displayName || user?.username}</span>
          </div>
          <button
            type="button"
            onClick={logout}
            className="text-muted-foreground hover:text-foreground text-xs transition-colors shrink-0"
          >
            {t`Logout`}
          </button>
        </div>
        <Copyright />
      </div>
    </div>
  );
};

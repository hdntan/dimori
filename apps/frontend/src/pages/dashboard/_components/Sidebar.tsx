import { t } from '@lingui/macro';
import { BriefcaseIcon, ClockCounterClockwise, Desktop, GearIcon, Globe, MagnifyingGlass, UsersThree } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { Link, useLocation } from 'react-router';

import { Copyright } from '@frontend/components/Copyright';
import { Separator } from '@frontend/components/Separator';
import { useAuth } from '@frontend/hooks/useAuth';
import { cn } from '@frontend/lib/utils';

type Props = {
  setOpen?: (open: boolean) => void;
};

const navItems = [
  { path: '/dashboard/search', label: () => t`Search`, icon: MagnifyingGlass, shortcut: '⇧F', roles: null as string[] | null },
  { path: '/dashboard/projects', label: () => t`Projects`, icon: BriefcaseIcon, shortcut: '⇧P', roles: null as string[] | null },
  { path: '/dashboard/servers', label: () => t`Servers`, icon: Desktop, shortcut: '⇧V', roles: null as string[] | null },
  { path: '/dashboard/domains', label: () => t`Domains`, icon: Globe, shortcut: '⇧D', roles: null as string[] | null },
  { path: '/dashboard/team', label: () => t`Team`, icon: UsersThree, shortcut: '⇧T', roles: ['OWNER', 'ADMIN'] },
  { path: '/dashboard/activity', label: () => t`Activity`, icon: ClockCounterClockwise, shortcut: '⇧L', roles: ['OWNER', 'ADMIN'] },
  { path: '/dashboard/settings', label: () => t`Settings`, icon: GearIcon, shortcut: '⇧S', roles: null as string[] | null },
];

export const Sidebar = ({ setOpen }: Props) => {
  const location = useLocation();
  const { user, logout } = useAuth();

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
        <Separator />
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-primary/10 text-primary flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold">
              {(user?.displayName || user?.username || '?')[0].toUpperCase()}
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

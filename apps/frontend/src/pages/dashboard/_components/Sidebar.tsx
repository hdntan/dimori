import { t } from '@lingui/macro';
import { BriefcaseIcon, ClockCounterClockwise, GearIcon, UserCircle, UsersThree } from '@phosphor-icons/react';
import { Link, useLocation } from 'react-router';

import { Button } from '@frontend/components/Button';
import { Copyright } from '@frontend/components/Copyright';
import { Separator } from '@frontend/components/Separator';
import { useAuth } from '@frontend/hooks/useAuth';
import { cn } from '@frontend/lib/utils';

type Props = {
  setOpen?: (open: boolean) => void;
};

const navItems = [
  { path: '/dashboard/projects', label: () => t`Projects`, icon: BriefcaseIcon, shortcut: '⇧P', roles: null as string[] | null },
  { path: '/dashboard/team', label: () => t`Team`, icon: UsersThree, shortcut: '⇧T', roles: ['OWNER', 'ADMIN'] },
  { path: '/dashboard/activity', label: () => t`Activity`, icon: ClockCounterClockwise, shortcut: '⇧L', roles: ['OWNER', 'ADMIN'] },
  { path: '/dashboard/settings', label: () => t`Settings`, icon: GearIcon, shortcut: '⇧S', roles: ['OWNER'] },
  { path: '/dashboard/account', label: () => t`Account`, icon: UserCircle, shortcut: '⇧A', roles: null as string[] | null },
];

export const Sidebar = ({ setOpen }: Props) => {
  const location = useLocation();
  const { user, logout } = useAuth();

  return (
    <div className="border-border bg-background flex h-full w-full flex-col border-r p-4">
      <Link to="/dashboard" onClick={() => setOpen?.(false)}>
        <span className="font-display text-base font-bold tracking-tight">Dimori</span>
      </Link>

      <Separator className="my-4" />

      <nav className="flex flex-1 flex-col gap-y-2">
        {navItems
          .filter((item) => !item.roles || (user?.workspaceRole && item.roles.includes(user.workspaceRole)))
          .map((item) => {
          const isActive = location.pathname.startsWith(item.path);
          return (
            <Button
              key={item.path}
              asChild
              variant="ghost"
              className={cn('justify-start gap-3', isActive && 'bg-secondary/50')}
            >
              <Link to={item.path} onClick={() => setOpen?.(false)}>
                <item.icon size={20} weight={isActive ? 'duotone' : 'regular'} />
                <span className="flex-1">{item.label()}</span>
                {!isActive && (
                  <span className="text-muted-foreground text-xs">{item.shortcut}</span>
                )}
                {isActive && (
                  <span className="bg-primary shadow-primary h-2 w-2 animate-pulse rounded-full shadow-[0_0_8px]" />
                )}
              </Link>
            </Button>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3">
        <Separator />
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">{user?.displayName || user?.username}</span>
          <Button variant="ghost" size="sm" onClick={logout}>
            {t`Logout`}
          </Button>
        </div>
        <Copyright />
      </div>
    </div>
  );
};

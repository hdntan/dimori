import { useEffect, useState } from 'react';

import { SidebarSimple } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { Outlet, useLocation, useNavigate } from 'react-router';

import { Button } from '@frontend/components/Button';
import { Sheet, SheetContent, SheetTrigger } from '@frontend/components/Sheet';
import { Sidebar } from '@frontend/pages/dashboard/_components/Sidebar';
import { useAuthStore } from '@frontend/stores/auth';

export const DashboardLayout = () => {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuthStore();

  // Scroll to top on route change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      )
        return;
      if (!e.shiftKey) return;

      const role = user?.workspaceRole;
      const isAdmin = role === 'OWNER' || role === 'ADMIN';

      switch (e.key) {
        case 'H':
          navigate('/dashboard');
          break;
        case 'P':
          navigate('/dashboard/projects');
          break;
        case 'T':
          if (isAdmin) navigate('/dashboard/team');
          break;
        case 'L':
          if (isAdmin) navigate('/dashboard/activity');
          break;
        case 'S':
          if (role === 'OWNER') navigate('/dashboard/settings');
          break;
        case 'F':
          navigate('/dashboard/search');
          break;
        case 'V':
          navigate('/dashboard/servers');
          break;
        case 'D':
          navigate('/dashboard/domains');
          break;
        case 'K':
          navigate('/dashboard/timesheet');
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate, user?.workspaceRole]);

  return (
    <div>
      {/* Mobile sidebar trigger */}
      <div className="sticky top-0 z-50 flex items-center justify-between p-4 pb-0 lg:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button size="icon" variant="ghost">
              <SidebarSimple size={20} />
            </Button>
          </SheetTrigger>
          <SheetContent showClose={false} side="left" className="w-[280px] p-0">
            <Sidebar setOpen={setOpen} />
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop sidebar */}
      <motion.div
        className="hidden lg:fixed lg:inset-y-0 lg:z-50 lg:flex lg:w-[280px]"
        initial={{ x: -280 }}
        animate={{ x: 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
      >
        <Sidebar />
      </motion.div>

      {/* Main content */}
      <main className="mx-4 my-4 sm:mx-6 lg:mx-8 lg:pl-[280px]">
        <Outlet />
      </main>
    </div>
  );
};

import { useState } from 'react';

import { SidebarSimple } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { Outlet } from 'react-router';

import { Button } from '@frontend/components/Button';
import { Sheet, SheetContent, SheetTrigger } from '@frontend/components/Sheet';
import { Sidebar } from '@frontend/pages/dashboard/_components/Sidebar';

export const DashboardLayout = () => {
  const [open, setOpen] = useState(false);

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
      <main className="mx-6 my-4 lg:mx-8 lg:pl-[280px]">
        <Outlet />
      </main>
    </div>
  );
};

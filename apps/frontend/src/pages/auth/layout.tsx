import { motion } from 'framer-motion';
import { Outlet } from 'react-router';

export const AuthLayout = () => {
  return (
    <div className="bg-background relative flex min-h-screen items-center justify-center px-4 overflow-hidden">
      {/* Ambient gradient orbs */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 -left-40 h-80 w-80 rounded-full bg-primary/[0.04] blur-3xl" />
        <div className="absolute -bottom-40 -right-40 h-80 w-80 rounded-full bg-primary/[0.03] blur-3xl" />
      </div>

      <motion.div
        className="relative w-full max-w-md space-y-8"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        <motion.div
          className="flex flex-col items-center gap-2"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1, duration: 0.4 }}
        >
          <span className="font-display text-3xl font-bold tracking-tight text-primary">Dimori</span>
          <span className="text-muted-foreground text-sm">Project Management System</span>
        </motion.div>
        <Outlet />
      </motion.div>
    </div>
  );
};

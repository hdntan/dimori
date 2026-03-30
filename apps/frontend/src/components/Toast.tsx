import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle, Info, WarningCircle, X } from '@phosphor-icons/react';

import { cn } from '@frontend/lib/utils';
import { useToastStore } from '@frontend/stores/toast';

const iconMap = {
  success: CheckCircle,
  error: WarningCircle,
  info: Info,
};

const styleMap = {
  success: 'border-success/20 bg-success/10 text-success',
  error: 'border-error/20 bg-error/10 text-error',
  info: 'border-primary/20 bg-primary/10 text-primary',
};

export function ToastContainer() {
  const { toasts, removeToast } = useToastStore();

  return (
    <div className="fixed bottom-4 right-4 z-[200] flex flex-col gap-2">
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon = iconMap[toast.type];
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 40, scale: 0.95 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className={cn(
                'flex items-center gap-2 rounded-lg border px-4 py-3 text-sm shadow-lg backdrop-blur-sm',
                styleMap[toast.type]
              )}
            >
              <Icon size={16} weight="fill" />
              <span className="flex-1">{toast.message}</span>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="opacity-60 hover:opacity-100 transition-opacity"
              >
                <X size={14} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

import { useState } from 'react';

import { t } from '@lingui/macro';
import { LockSimple, ShieldCheck } from '@phosphor-icons/react';
import { motion, AnimatePresence } from 'framer-motion';

import { Button } from '@frontend/components/Button';
import { cn } from '@frontend/lib/utils';
import { useVaultStore } from '@frontend/stores/vault';

import { SuperPasswordDialog } from '../_dialog/SuperPasswordDialog';

type Props = {
  children: React.ReactNode;
};

export const VaultGate = ({ children }: Props) => {
  const { isUnlocked } = useVaultStore();
  const [showDialog, setShowDialog] = useState(false);

  if (isUnlocked) {
    return (
      <AnimatePresence>
        <motion.div
          initial={{ filter: 'blur(8px)', opacity: 0.5 }}
          animate={{ filter: 'blur(0px)', opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    );
  }

  return (
    <>
      <div className="relative overflow-hidden rounded-xl border border-border/50">
        {/* Blurred placeholder skeleton */}
        <div className="pointer-events-none select-none p-6 opacity-20 blur-sm">
          <div className="space-y-2.5">
            <div className="bg-muted-foreground/20 h-3 w-full rounded-full" />
            <div className="bg-muted-foreground/20 h-3 w-4/5 rounded-full" />
            <div className="bg-muted-foreground/20 h-3 w-3/5 rounded-full" />
            <div className="bg-muted-foreground/20 h-3 w-2/5 rounded-full" />
          </div>
        </div>

        {/* Glass overlay */}
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/60 backdrop-blur-md">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.3 }}
            className="flex flex-col items-center"
          >
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted/80 ring-1 ring-border/50">
              <LockSimple size={24} weight="duotone" className="text-muted-foreground" />
            </div>
            <p className="text-sm font-medium">{t`Vault Locked`}</p>
            <p className="text-muted-foreground mt-1 text-xs">{t`Unlock to view encrypted data`}</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4 gap-2"
              onClick={() => setShowDialog(true)}
            >
              <ShieldCheck size={14} weight="duotone" />
              {t`Enter Super Password`}
            </Button>
          </motion.div>
        </div>
      </div>

      <SuperPasswordDialog open={showDialog} onOpenChange={setShowDialog} mode="verify" />
    </>
  );
};

import { useState } from 'react';

import { t } from '@lingui/macro';
import { LockSimple, ShieldCheck } from '@phosphor-icons/react';
import { motion, AnimatePresence } from 'framer-motion';

import { Button } from '@frontend/components/Button';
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
      <motion.div
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-xl border border-border/30"
      >
        {/* Minimal skeleton behind glass */}
        <div className="pointer-events-none select-none px-6 py-8 opacity-[0.07] blur-[2px]">
          <div className="space-y-4">
            <div>
              <div className="bg-muted-foreground mb-2 h-2 w-8 rounded-full" />
              <div className="flex gap-3">
                <div className="bg-muted-foreground h-12 flex-1 rounded-lg" />
                <div className="bg-muted-foreground h-12 flex-1 rounded-lg" />
                <div className="bg-muted-foreground h-12 flex-1 rounded-lg" />
              </div>
            </div>
            <div>
              <div className="bg-muted-foreground mb-2 h-2 w-16 rounded-full" />
              <div className="flex gap-3">
                <div className="bg-muted-foreground h-12 flex-1 rounded-lg" />
                <div className="bg-muted-foreground h-12 flex-1 rounded-lg" />
                <div className="bg-muted-foreground h-12 flex-1 rounded-lg" />
              </div>
            </div>
          </div>
        </div>

        {/* Glass overlay — compact horizontal layout */}
        <div className="absolute inset-0 flex items-center justify-center bg-background/70 backdrop-blur-md">
          <div className="flex items-center gap-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted/60 ring-1 ring-border/30">
              <LockSimple size={18} weight="duotone" className="text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm font-medium">{t`Vault Locked`}</p>
              <p className="text-muted-foreground/60 text-xs">{t`Unlock to view .env & credentials`}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="ml-2 gap-1.5"
              onClick={() => setShowDialog(true)}
            >
              <ShieldCheck size={14} weight="duotone" />
              {t`Unlock`}
            </Button>
          </div>
        </div>
      </motion.div>

      <SuperPasswordDialog open={showDialog} onOpenChange={setShowDialog} mode="verify" />
    </>
  );
};

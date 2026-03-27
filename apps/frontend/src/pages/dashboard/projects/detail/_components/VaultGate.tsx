import { useState } from 'react';

import { t } from '@lingui/macro';
import { LockSimpleIcon, LockSimpleOpenIcon } from '@phosphor-icons/react';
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
      <div className="border-border relative rounded-lg border p-6">
        {/* Blurred placeholder */}
        <div className="pointer-events-none select-none opacity-30 blur-sm">
          <div className="space-y-2">
            <div className="bg-muted h-3 w-full rounded" />
            <div className="bg-muted h-3 w-3/4 rounded" />
            <div className="bg-muted h-3 w-1/2 rounded" />
          </div>
        </div>

        {/* Unlock overlay */}
        <div className="bg-background/80 absolute inset-0 flex flex-col items-center justify-center rounded-lg backdrop-blur-sm">
          <LockSimpleIcon size={32} weight="duotone" className="text-muted-foreground mb-3" />
          <p className="text-muted-foreground mb-3 text-sm">{t`Unlock vault to view`}</p>
          <Button variant="outline" size="sm" onClick={() => setShowDialog(true)}>
            {t`Enter Super Password`}
          </Button>
        </div>
      </div>

      <SuperPasswordDialog open={showDialog} onOpenChange={setShowDialog} mode="verify" />
    </>
  );
};

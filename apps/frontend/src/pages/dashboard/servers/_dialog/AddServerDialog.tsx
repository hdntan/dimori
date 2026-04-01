import { useState } from 'react';

import { t } from '@lingui/macro';
import { Desktop } from '@phosphor-icons/react';

import { Button } from '@frontend/components/Button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@frontend/components/Dialog';
import { useCreateServer } from '@frontend/hooks/useServers';
import { useToastStore } from '@frontend/stores/toast';
import type { ServerProvider, ServerStatus } from '@frontend/types/server';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
};

const inputClass =
  'border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 transition-colors';

export const AddServerDialog = ({ open, onOpenChange, workspaceId }: Props) => {
  const addToast = useToastStore((s) => s.addToast);
  const createServer = useCreateServer();

  const [name, setName] = useState('');
  const [ipAddress, setIpAddress] = useState('');
  const [provider, setProvider] = useState<ServerProvider>('OTHER');
  const [sshUser, setSshUser] = useState('');
  const [sshPort, setSshPort] = useState('22');
  const [os, setOs] = useState('');
  const [cpu, setCpu] = useState('');
  const [ram, setRam] = useState('');
  const [disk, setDisk] = useState('');
  const [region, setRegion] = useState('');
  const [monthlyCost, setMonthlyCost] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [status, setStatus] = useState<ServerStatus>('ACTIVE');
  const [notes, setNotes] = useState('');

  const canSubmit = name.trim() && ipAddress.trim() && !createServer.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createServer.mutateAsync({
        workspaceId,
        name: name.trim(),
        ipAddress: ipAddress.trim(),
        provider,
        sshUser: sshUser || undefined,
        sshPort: sshPort ? parseInt(sshPort, 10) : undefined,
        os: os || undefined,
        cpu: cpu || undefined,
        ram: ram || undefined,
        disk: disk || undefined,
        region: region || undefined,
        monthlyCost: monthlyCost ? parseFloat(monthlyCost) : undefined,
        expiryDate: expiryDate || undefined,
        status,
        notes: notes || undefined,
      });
      addToast(t`Server "${name}" created`);
      onOpenChange(false);
      // Reset
      setName(''); setIpAddress(''); setProvider('OTHER');
      setSshUser(''); setSshPort('22'); setOs('');
      setCpu(''); setRam(''); setDisk('');
      setRegion(''); setMonthlyCost(''); setExpiryDate('');
      setStatus('ACTIVE'); setNotes('');
    } catch {
      addToast(t`Failed to create server`, 'error');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg gap-0 overflow-hidden p-0">
        <DialogHeader className="px-5 pt-5 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
              <Desktop size={18} weight="duotone" className="text-primary" />
            </div>
            <DialogTitle>{t`Add Server`}</DialogTitle>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="max-h-[60vh] overflow-y-auto px-5 py-4">
            {/* General */}
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/50 mb-2">{t`General`}</p>
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">{t`Server Name`}</label>
                  <input type="text" value={name} onChange={(e) => setName(e.target.value)} required autoFocus className={inputClass} placeholder={t`Production API`} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">{t`IP Address`}</label>
                  <input type="text" value={ipAddress} onChange={(e) => setIpAddress(e.target.value)} required className={inputClass} placeholder="192.168.1.1" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">{t`Provider`}</label>
                  <select value={provider} onChange={(e) => setProvider(e.target.value as ServerProvider)} className={inputClass}>
                    <option value="HOSTINGER">Hostinger</option>
                    <option value="AWS">AWS</option>
                    <option value="GOOGLE_CLOUD">Google Cloud</option>
                    <option value="DIGITAL_OCEAN">DigitalOcean</option>
                    <option value="LINODE">Linode</option>
                    <option value="OTHER">{t`Other`}</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">{t`Status`}</label>
                  <select value={status} onChange={(e) => setStatus(e.target.value as ServerStatus)} className={inputClass}>
                    <option value="ACTIVE">{t`Active`}</option>
                    <option value="INACTIVE">{t`Inactive`}</option>
                    <option value="MAINTENANCE">{t`Maintenance`}</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Connection */}
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/50 mt-5 mb-2">{t`Connection`}</p>
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">{t`SSH User`}</label>
                  <input type="text" value={sshUser} onChange={(e) => setSshUser(e.target.value)} className={inputClass} placeholder="root" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">{t`SSH Port`}</label>
                  <input type="number" value={sshPort} onChange={(e) => setSshPort(e.target.value)} className={inputClass} placeholder="22" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">{t`Region`}</label>
                  <input type="text" value={region} onChange={(e) => setRegion(e.target.value)} className={inputClass} placeholder="us-east-1" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">{t`OS`}</label>
                  <input type="text" value={os} onChange={(e) => setOs(e.target.value)} className={inputClass} placeholder="Ubuntu 22.04" />
                </div>
              </div>
            </div>

            {/* Hardware */}
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/50 mt-5 mb-2">{t`Hardware`}</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">{t`CPU`}</label>
                <input type="text" value={cpu} onChange={(e) => setCpu(e.target.value)} className={inputClass} placeholder="2 vCPU" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">{t`RAM`}</label>
                <input type="text" value={ram} onChange={(e) => setRam(e.target.value)} className={inputClass} placeholder="4 GB" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">{t`Disk`}</label>
                <input type="text" value={disk} onChange={(e) => setDisk(e.target.value)} className={inputClass} placeholder="80 GB SSD" />
              </div>
            </div>

            {/* Billing */}
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/50 mt-5 mb-2">{t`Billing`}</p>
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">{t`Monthly Cost ($)`}</label>
                  <input type="number" step="0.01" value={monthlyCost} onChange={(e) => setMonthlyCost(e.target.value)} className={inputClass} placeholder="12.99" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">{t`Expiry Date`}</label>
                  <input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} className={inputClass} />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">{t`Notes`}</label>
                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className={inputClass + ' h-auto resize-none'} placeholder={t`Optional notes...`} />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between border-t border-border/30 bg-muted/5 px-5 py-3">
            <p className="text-muted-foreground/40 text-[10px]">
              {canSubmit ? t`Ready to create` : t`Name and IP required`}
            </p>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
                {t`Cancel`}
              </Button>
              <Button type="submit" size="sm" disabled={!canSubmit} className="gap-1.5">
                <Desktop size={12} />
                {createServer.isPending ? t`Creating...` : t`Add Server`}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

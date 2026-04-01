import { useState } from 'react';

import { t } from '@lingui/macro';
import { Globe } from '@phosphor-icons/react';

import { Button } from '@frontend/components/Button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@frontend/components/Dialog';
import { useCreateDomain } from '@frontend/hooks/useDomains';
import { useServers } from '@frontend/hooks/useServers';
import { useToastStore } from '@frontend/stores/toast';
import type { SslStatus } from '@frontend/types/domain';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
};

const inputClass =
  'border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 transition-colors';

export const AddDomainDialog = ({ open, onOpenChange, workspaceId }: Props) => {
  const addToast = useToastStore((s) => s.addToast);
  const createDomain = useCreateDomain();
  const { data: servers } = useServers(workspaceId);

  const [domainName, setDomainName] = useState('');
  const [registrar, setRegistrar] = useState('');
  const [serverId, setServerId] = useState('');
  const [sslStatus, setSslStatus] = useState<SslStatus>('NONE');
  const [expiryDate, setExpiryDate] = useState('');
  const [dnsProvider, setDnsProvider] = useState('');
  const [notes, setNotes] = useState('');

  const canSubmit = domainName.trim() && !createDomain.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createDomain.mutateAsync({
        workspaceId,
        domainName: domainName.trim(),
        registrar: registrar || undefined,
        serverId: serverId || undefined,
        sslStatus,
        expiryDate: expiryDate || undefined,
        dnsProvider: dnsProvider || undefined,
        notes: notes || undefined,
      });
      addToast(t`Domain "${domainName}" created`);
      onOpenChange(false);
      setDomainName(''); setRegistrar(''); setServerId('');
      setSslStatus('NONE'); setExpiryDate(''); setDnsProvider(''); setNotes('');
    } catch {
      addToast(t`Failed to create domain`, 'error');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md gap-0 overflow-hidden p-0">
        <DialogHeader className="px-5 pt-5 pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/10">
              <Globe size={18} weight="duotone" className="text-emerald-400" />
            </div>
            <DialogTitle>{t`Add Domain`}</DialogTitle>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="px-5 py-4">
            {/* Domain Info */}
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/50 mb-2">{t`Domain Info`}</p>
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">{t`Domain Name`}</label>
                  <input type="text" value={domainName} onChange={(e) => setDomainName(e.target.value)} required autoFocus className={inputClass} placeholder="example.com" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">{t`Registrar`}</label>
                  <input type="text" value={registrar} onChange={(e) => setRegistrar(e.target.value)} className={inputClass} placeholder="GoDaddy, Namecheap..." />
                </div>
              </div>
            </div>

            {/* Infrastructure */}
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/50 mt-5 mb-2">{t`Infrastructure`}</p>
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">{t`Linked Server`}</label>
                  <select value={serverId} onChange={(e) => setServerId(e.target.value)} className={inputClass}>
                    <option value="">{t`None`}</option>
                    {servers?.map((s) => (
                      <option key={s.id} value={s.id}>{s.name} ({s.ip_address})</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">{t`DNS Provider`}</label>
                  <input type="text" value={dnsProvider} onChange={(e) => setDnsProvider(e.target.value)} className={inputClass} placeholder="Cloudflare, Route53..." />
                </div>
              </div>
            </div>

            {/* Security & Expiry */}
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/50 mt-5 mb-2">{t`Security & Expiry`}</p>
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">{t`SSL Status`}</label>
                  <select value={sslStatus} onChange={(e) => setSslStatus(e.target.value as SslStatus)} className={inputClass}>
                    <option value="NONE">{t`No SSL`}</option>
                    <option value="ACTIVE">{t`Active`}</option>
                    <option value="EXPIRED">{t`Expired`}</option>
                  </select>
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
              {canSubmit ? t`Ready to create` : t`Domain name required`}
            </p>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
                {t`Cancel`}
              </Button>
              <Button type="submit" size="sm" disabled={!canSubmit} className="gap-1.5">
                <Globe size={12} />
                {createDomain.isPending ? t`Creating...` : t`Add Domain`}
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

import { useState } from 'react';

import { t } from '@lingui/macro';
import { Globe, MagnifyingGlass, PlusIcon, ShieldCheck, ShieldSlash, Trash } from '@phosphor-icons/react';
import { motion } from 'framer-motion';

import { Badge } from '@frontend/components/Badge';
import { Button } from '@frontend/components/Button';
import { Dialog, DialogContent, DialogTitle } from '@frontend/components/Dialog';
import { EmptyState } from '@frontend/components/EmptyState';
import { PageTransition } from '@frontend/components/PageTransition';
import { useDeleteDomain, useDomains } from '@frontend/hooks/useDomains';
import { cn } from '@frontend/lib/utils';
import { useAuthStore } from '@frontend/stores/auth';
import { useToastStore } from '@frontend/stores/toast';
import type { Domain, SslStatus } from '@frontend/types/domain';

import { AddDomainDialog } from './_dialog/AddDomainDialog';

const sslVariant = (status: SslStatus) => {
  switch (status) {
    case 'ACTIVE': return 'success';
    case 'EXPIRED': return 'destructive';
    default: return 'secondary';
  }
};

const sslLabel: Record<SslStatus, string> = {
  ACTIVE: 'SSL Active',
  EXPIRED: 'SSL Expired',
  NONE: 'No SSL',
};

export const DomainsPage = () => {
  const { user } = useAuthStore();
  const workspaceId = user?.workspaceId;
  const { data: domains, isLoading, error } = useDomains(workspaceId);
  const deleteDomain = useDeleteDomain();
  const addToast = useToastStore((s) => s.addToast);

  const [showAdd, setShowAdd] = useState(false);
  const [deletingDomain, setDeletingDomain] = useState<Domain | null>(null);
  const [sslFilter, setSslFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const handleDelete = async () => {
    if (!workspaceId || !deletingDomain) return;
    try {
      await deleteDomain.mutateAsync({ workspaceId, domainId: deletingDomain.id });
      addToast(t`Domain "${deletingDomain.domain_name}" deleted`);
      setDeletingDomain(null);
    } catch {
      addToast(t`Failed to delete domain`, 'error');
    }
  };

  const isExpiringSoon = (date: string | null) => {
    if (!date) return false;
    const diff = new Date(date).getTime() - Date.now();
    return diff > 0 && diff < 30 * 24 * 60 * 60 * 1000; // 30 days
  };

  return (
    <PageTransition>
      <div>
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">{t`Domains`}</h1>
            {domains && (
              <p className="text-muted-foreground mt-1 text-sm">
                {domains.length} {domains.length === 1 ? t`domain` : t`domains`}
              </p>
            )}
          </div>
          <Button size="sm" className="gap-1.5" onClick={() => setShowAdd(true)}>
            <PlusIcon size={14} />
            {t`Add Domain`}
          </Button>
        </div>

        {/* SSL filter */}
        {domains && domains.length > 1 && (
          <div className="mt-4 flex gap-1.5">
            {(['ALL', 'ACTIVE', 'EXPIRED', 'NONE'] as const).map((s) => {
              const count = s === 'ALL' ? domains.length : domains.filter((d) => d.ssl_status === s).length;
              if (s !== 'ALL' && count === 0) return null;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSslFilter(s)}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                    sslFilter === s
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  )}
                >
                  {s === 'ALL' ? t`All` : sslLabel[s]}
                  <span className="ml-1.5 tabular-nums opacity-50">{count}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Search */}
        {domains && domains.length > 3 && (
          <div className="relative mt-3">
            <MagnifyingGlass size={14} className="text-muted-foreground/40 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t`Search domains...`}
              className="border-border/30 bg-muted/10 placeholder:text-muted-foreground/30 focus-visible:ring-primary h-9 w-full rounded-lg border pl-9 pr-3 text-sm focus-visible:outline-none focus-visible:ring-1"
            />
          </div>
        )}

        {/* Content */}
        <div className="mt-4">
          {isLoading && (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="bg-muted h-16 animate-pulse rounded-xl" />
              ))}
            </div>
          )}

          {error && (
            <div className="bg-error/10 text-error rounded-md p-4 text-sm">
              {t`Failed to load domains.`}
            </div>
          )}

          {!isLoading && !error && (!domains || domains.length === 0) && (
            <EmptyState
              icon={Globe}
              title={t`No domains`}
              description={t`Add your first domain to track DNS and SSL.`}
              actionLabel={t`Add Domain`}
              onAction={() => setShowAdd(true)}
            />
          )}

          {!isLoading && !error && domains && domains.length > 0 && (
            <div className="space-y-2">
              {domains
                .filter((d) => sslFilter === 'ALL' || d.ssl_status === sslFilter)
                .filter((d) => {
                  if (!searchQuery) return true;
                  const q = searchQuery.toLowerCase();
                  return d.domain_name.toLowerCase().includes(q) || (d.registrar || '').toLowerCase().includes(q) || (d.dns_provider || '').toLowerCase().includes(q);
                })
                .map((domain, index) => (
                <motion.div
                  key={domain.id}
                  className="group flex items-center gap-4 rounded-xl border border-border/50 px-4 py-3.5 transition-all hover:border-border"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                >
                  {/* SSL icon */}
                  <div className={cn(
                    'flex h-10 w-10 items-center justify-center rounded-lg',
                    domain.ssl_status === 'ACTIVE' ? 'bg-emerald-500/10' :
                    domain.ssl_status === 'EXPIRED' ? 'bg-rose-500/10' : 'bg-muted'
                  )}>
                    {domain.ssl_status === 'ACTIVE' ? (
                      <ShieldCheck size={18} weight="duotone" className="text-emerald-400" />
                    ) : domain.ssl_status === 'EXPIRED' ? (
                      <ShieldSlash size={18} weight="duotone" className="text-rose-400" />
                    ) : (
                      <Globe size={18} weight="duotone" className="text-muted-foreground" />
                    )}
                  </div>

                  {/* Info */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold truncate">{domain.domain_name}</p>
                      <Badge variant={sslVariant(domain.ssl_status) as any} className="text-[10px] px-1.5 py-0">
                        {sslLabel[domain.ssl_status]}
                      </Badge>
                      {isExpiringSoon(domain.expiry_date) && (
                        <Badge variant="warning" className="text-[10px] px-1.5 py-0">
                          {t`Expiring Soon`}
                        </Badge>
                      )}
                    </div>
                    <div className="text-muted-foreground/50 mt-0.5 flex items-center gap-2 text-xs">
                      {domain.registrar && <span>{domain.registrar}</span>}
                      {domain.dns_provider && (
                        <>
                          <span className="mx-0.5">·</span>
                          <span>DNS: {domain.dns_provider}</span>
                        </>
                      )}
                      {domain.servers && (
                        <>
                          <span className="mx-0.5">·</span>
                          <span className="font-mono">{domain.servers.ip_address}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Linked server */}
                  {domain.servers && (
                    <span className="text-xs text-muted-foreground hidden sm:inline">
                      {domain.servers.name}
                    </span>
                  )}

                  {/* Expiry */}
                  {domain.expiry_date && (
                    <span className={cn(
                      'text-xs',
                      isExpiringSoon(domain.expiry_date) ? 'text-amber-400' : 'text-muted-foreground/40'
                    )}>
                      {new Date(domain.expiry_date).toLocaleDateString()}
                    </span>
                  )}

                  {/* Actions */}
                  <div className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-error"
                      onClick={() => setDeletingDomain(domain)}
                      title={t`Delete`}
                    >
                      <Trash size={14} />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Confirm Delete */}
        <Dialog open={!!deletingDomain} onOpenChange={(open) => !open && setDeletingDomain(null)}>
          <DialogContent className="max-w-sm gap-0 overflow-hidden p-0">
            <div className="px-5 pt-5 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-error/10">
                  <Trash size={18} weight="duotone" className="text-error" />
                </div>
                <div>
                  <DialogTitle>{t`Delete Domain`}</DialogTitle>
                  <p className="text-muted-foreground/60 mt-0.5 text-xs">{deletingDomain?.domain_name}</p>
                </div>
              </div>
              <p className="text-muted-foreground mt-4 text-sm">
                {t`This will permanently remove this domain from your workspace.`}
              </p>
            </div>
            <div className="flex justify-end gap-2 border-t border-border/30 bg-muted/5 px-5 py-3">
              <Button variant="ghost" size="sm" onClick={() => setDeletingDomain(null)}>{t`Cancel`}</Button>
              <Button variant="destructive" size="sm" onClick={handleDelete} disabled={deleteDomain.isPending} className="gap-1.5">
                <Trash size={12} />
                {deleteDomain.isPending ? t`Deleting...` : t`Delete Domain`}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {workspaceId && (
          <AddDomainDialog open={showAdd} onOpenChange={setShowAdd} workspaceId={workspaceId} />
        )}
      </div>
    </PageTransition>
  );
};

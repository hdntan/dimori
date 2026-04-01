import { useState } from 'react';

import { t } from '@lingui/macro';
import { ArrowSquareOut, Copy, Globe, Link as LinkIcon, MagnifyingGlass, PlusIcon, ShieldCheck, ShieldSlash, Trash, Warning } from '@phosphor-icons/react';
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
    case 'EXPIRED': return 'error';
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

  if (!workspaceId) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Globe size={48} weight="duotone" className="text-muted-foreground mb-4" />
        <h3 className="text-lg font-medium">{t`No workspace`}</h3>
        <p className="text-muted-foreground mt-1 text-sm">{t`Create a workspace first to manage domains.`}</p>
      </div>
    );
  }

  return (
    <PageTransition>
      <div className="pb-8">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">{t`Domains`}</h1>
            <p className="text-muted-foreground mt-1 text-sm">
              {domains ? `${domains.length} ${domains.length === 1 ? t`domain` : t`domains`}` : t`Manage DNS and SSL certificates`}
            </p>
          </div>
          <Button size="sm" className="gap-1.5 w-fit" onClick={() => setShowAdd(true)}>
            <PlusIcon size={14} />
            {t`Add Domain`}
          </Button>
        </div>

        {/* Summary stats */}
        {domains && domains.length > 0 && (
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="flex items-center gap-3 rounded-lg border border-border/30 px-4 py-3">
              <ShieldCheck size={16} weight="duotone" className="text-emerald-400" />
              <div>
                <p className="text-lg font-bold tabular-nums">{domains.filter((d) => d.ssl_status === 'ACTIVE').length}</p>
                <p className="text-[10px] text-muted-foreground/50">{t`SSL Active`}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-border/30 px-4 py-3">
              <ShieldSlash size={16} weight="duotone" className="text-rose-400" />
              <div>
                <p className="text-lg font-bold tabular-nums">{domains.filter((d) => d.ssl_status === 'EXPIRED').length}</p>
                <p className="text-[10px] text-muted-foreground/50">{t`SSL Expired`}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-border/30 px-4 py-3">
              <Warning size={16} weight="duotone" className="text-amber-400" />
              <div>
                <p className="text-lg font-bold tabular-nums">{domains.filter((d) => isExpiringSoon(d.expiry_date)).length}</p>
                <p className="text-[10px] text-muted-foreground/50">{t`Expiring Soon`}</p>
              </div>
            </div>
          </div>
        )}

        {/* SSL filter */}
        {domains && domains.length > 1 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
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
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <motion.div
                  key={i}
                  className="flex items-center gap-4 rounded-xl border border-border/50 px-4 py-3.5"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.1 }}
                >
                  <div className="h-10 w-10 animate-pulse rounded-lg bg-muted" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-2/5 animate-pulse rounded bg-muted" />
                    <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
                  </div>
                  <div className="hidden sm:block h-4 w-20 animate-pulse rounded bg-muted" />
                </motion.div>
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
                      <Badge variant={sslVariant(domain.ssl_status) as any} className="text-[10px] px-1.5 py-0 shrink-0">
                        {sslLabel[domain.ssl_status]}
                      </Badge>
                      {isExpiringSoon(domain.expiry_date) && (
                        <Badge variant="warning" className="text-[10px] px-1.5 py-0 shrink-0 hidden sm:inline-flex">
                          {t`Expiring Soon`}
                        </Badge>
                      )}
                    </div>
                    <div className="text-muted-foreground/50 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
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
                    <div className="hidden sm:flex items-center gap-1.5 rounded-md bg-muted/50 px-2 py-1">
                      <LinkIcon size={10} className="text-muted-foreground/40" />
                      <span className="text-[10px] text-muted-foreground">{domain.servers.name}</span>
                    </div>
                  )}

                  {/* Expiry */}
                  {domain.expiry_date && (
                    <div className="hidden sm:flex flex-col items-end">
                      <span className={cn(
                        'text-xs tabular-nums',
                        isExpiringSoon(domain.expiry_date) ? 'text-amber-400 font-medium' : 'text-muted-foreground/40'
                      )}>
                        {new Date(domain.expiry_date).toLocaleDateString()}
                      </span>
                      <span className="text-[10px] text-muted-foreground/30">{t`expires`}</span>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-foreground"
                      onClick={() => window.open(`https://${domain.domain_name}`, '_blank')}
                      title={t`Open in browser`}
                    >
                      <ArrowSquareOut size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-foreground"
                      onClick={() => {
                        navigator.clipboard.writeText(domain.domain_name);
                        addToast(t`Domain copied`);
                      }}
                      title={t`Copy domain`}
                    >
                      <Copy size={14} />
                    </Button>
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

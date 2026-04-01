import { useState } from 'react';

import { t } from '@lingui/macro';
import { CheckCircle, Copy, Desktop, MagnifyingGlass, PencilSimple, PlusIcon, Terminal, Trash, Warning } from '@phosphor-icons/react';
import { motion } from 'framer-motion';

import { Badge } from '@frontend/components/Badge';
import { Button } from '@frontend/components/Button';
import { Dialog, DialogContent, DialogTitle } from '@frontend/components/Dialog';
import { EmptyState } from '@frontend/components/EmptyState';
import { PageTransition } from '@frontend/components/PageTransition';
import { useDeleteServer, useServers } from '@frontend/hooks/useServers';
import { cn } from '@frontend/lib/utils';
import { useAuthStore } from '@frontend/stores/auth';
import { useToastStore } from '@frontend/stores/toast';
import type { Server, ServerProvider } from '@frontend/types/server';

import { AddServerDialog } from './_dialog/AddServerDialog';

const providerLabel: Record<ServerProvider, string> = {
  HOSTINGER: 'Hostinger',
  AWS: 'AWS',
  GOOGLE_CLOUD: 'Google Cloud',
  DIGITAL_OCEAN: 'DigitalOcean',
  LINODE: 'Linode',
  OTHER: 'Other',
};

const providerColor: Record<ServerProvider, string> = {
  HOSTINGER: 'bg-violet-500/10 text-violet-400',
  AWS: 'bg-amber-500/10 text-amber-400',
  GOOGLE_CLOUD: 'bg-blue-500/10 text-blue-400',
  DIGITAL_OCEAN: 'bg-sky-500/10 text-sky-400',
  LINODE: 'bg-emerald-500/10 text-emerald-400',
  OTHER: 'bg-muted text-muted-foreground',
};

const statusVariant = (status: string) => {
  switch (status) {
    case 'ACTIVE': return 'success';
    case 'MAINTENANCE': return 'warning';
    default: return 'secondary';
  }
};

export const ServersPage = () => {
  const { user } = useAuthStore();
  const workspaceId = user?.workspaceId;
  const { data: servers, isLoading, error } = useServers(workspaceId);
  const deleteServer = useDeleteServer();
  const addToast = useToastStore((s) => s.addToast);

  const [showAdd, setShowAdd] = useState(false);
  const [deletingServer, setDeletingServer] = useState<Server | null>(null);
  const [providerFilter, setProviderFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const handleCopyIp = (ip: string) => {
    navigator.clipboard.writeText(ip);
    addToast(t`IP address copied`);
  };

  const handleCopySsh = (server: Server) => {
    const cmd = `ssh ${server.ssh_user || 'root'}@${server.ip_address}${server.ssh_port !== 22 ? ` -p ${server.ssh_port}` : ''}`;
    navigator.clipboard.writeText(cmd);
    addToast(t`SSH command copied`);
  };

  const isExpiringSoon = (date: string | null) => {
    if (!date) return false;
    const diff = new Date(date).getTime() - Date.now();
    return diff > 0 && diff < 30 * 24 * 60 * 60 * 1000;
  };

  const handleDelete = async () => {
    if (!workspaceId || !deletingServer) return;
    try {
      await deleteServer.mutateAsync({ workspaceId, serverId: deletingServer.id });
      addToast(t`Server "${deletingServer.name}" deleted`);
      setDeletingServer(null);
    } catch {
      addToast(t`Failed to delete server`, 'error');
    }
  };

  if (!workspaceId) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <Desktop size={48} weight="duotone" className="text-muted-foreground mb-4" />
        <h3 className="text-lg font-medium">{t`No workspace`}</h3>
        <p className="text-muted-foreground mt-1 text-sm">{t`Create a workspace first to manage servers.`}</p>
      </div>
    );
  }

  return (
    <PageTransition>
      <div className="pb-8">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold">{t`Servers`}</h1>
            <p className="text-muted-foreground mt-1 text-sm">
              {servers ? `${servers.length} ${servers.length === 1 ? t`server` : t`servers`}` : t`Manage your infrastructure`}
            </p>
          </div>
          <Button size="sm" className="gap-1.5 w-fit" onClick={() => setShowAdd(true)}>
            <PlusIcon size={14} />
            {t`Add Server`}
          </Button>
        </div>

        {/* Summary stats */}
        {servers && servers.length > 0 && (
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="flex items-center gap-3 rounded-lg border border-border/30 px-4 py-3">
              <CheckCircle size={16} weight="duotone" className="text-emerald-400" />
              <div>
                <p className="text-lg font-bold tabular-nums">{servers.filter((s) => s.status === 'ACTIVE').length}</p>
                <p className="text-[10px] text-muted-foreground/50">{t`Active`}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-border/30 px-4 py-3">
              <Warning size={16} weight="duotone" className="text-amber-400" />
              <div>
                <p className="text-lg font-bold tabular-nums">{servers.filter((s) => isExpiringSoon(s.expiry_date)).length}</p>
                <p className="text-[10px] text-muted-foreground/50">{t`Expiring Soon`}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-border/30 px-4 py-3">
              <Desktop size={16} weight="duotone" className="text-primary" />
              <div>
                <p className="text-lg font-bold tabular-nums">
                  ${servers.reduce((sum, s) => sum + (s.monthly_cost ?? 0), 0).toFixed(0)}
                </p>
                <p className="text-[10px] text-muted-foreground/50">{t`Monthly Total`}</p>
              </div>
            </div>
          </div>
        )}

        {/* Provider filter */}
        {servers && servers.length > 1 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {['ALL', ...Object.keys(providerLabel).filter((p) => servers.some((s) => s.provider === p))].map((p) => {
              const count = p === 'ALL' ? servers.length : servers.filter((s) => s.provider === p).length;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setProviderFilter(p)}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                    providerFilter === p
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  )}
                >
                  {p === 'ALL' ? t`All` : providerLabel[p as ServerProvider]}
                  <span className="ml-1.5 tabular-nums opacity-50">{count}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Search */}
        {servers && servers.length > 3 && (
          <div className="relative mt-3">
            <MagnifyingGlass size={14} className="text-muted-foreground/40 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t`Search servers...`}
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
                    <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
                    <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
                  </div>
                  <div className="hidden sm:block h-4 w-16 animate-pulse rounded bg-muted" />
                </motion.div>
              ))}
            </div>
          )}

          {error && (
            <div className="bg-error/10 text-error rounded-md p-4 text-sm">
              {t`Failed to load servers.`}
            </div>
          )}

          {!isLoading && !error && (!servers || servers.length === 0) && (
            <EmptyState
              icon={Desktop}
              title={t`No servers`}
              description={t`Add your first server to track infrastructure.`}
              actionLabel={t`Add Server`}
              onAction={() => setShowAdd(true)}
            />
          )}

          {!isLoading && !error && servers && servers.length > 0 && (
            <div className="space-y-2">
              {servers
                .filter((s) => providerFilter === 'ALL' || s.provider === providerFilter)
                .filter((s) => {
                  if (!searchQuery) return true;
                  const q = searchQuery.toLowerCase();
                  return s.name.toLowerCase().includes(q) || s.ip_address.includes(q) || (s.region || '').toLowerCase().includes(q);
                })
                .map((server, index) => (
                <motion.div
                  key={server.id}
                  className="group flex items-center gap-4 rounded-xl border border-border/50 px-4 py-3.5 transition-all hover:border-border"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                >
                  {/* Provider icon */}
                  <div className={cn('flex h-10 w-10 items-center justify-center rounded-lg text-xs font-bold', providerColor[server.provider])}>
                    {providerLabel[server.provider].substring(0, 2).toUpperCase()}
                  </div>

                  {/* Info */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold truncate min-w-0">{server.name}</p>
                      <Badge variant={statusVariant(server.status) as any} className="text-[10px] px-1.5 py-0 shrink-0">
                        {server.status}
                      </Badge>
                      {isExpiringSoon(server.expiry_date) && (
                        <Badge variant="warning" className="text-[10px] px-1.5 py-0 shrink-0 hidden sm:inline-flex">
                          {t`Expiring Soon`}
                        </Badge>
                      )}
                    </div>
                    <div className="text-muted-foreground/50 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                      <span className="font-mono">{server.ip_address}</span>
                      <span className="mx-0.5">·</span>
                      <span>{providerLabel[server.provider]}</span>
                      {server.region && (
                        <>
                          <span className="mx-0.5">·</span>
                          <span>{server.region}</span>
                        </>
                      )}
                      {server.os && (
                        <>
                          <span className="mx-0.5">·</span>
                          <span>{server.os}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Specs */}
                  {(server.cpu || server.ram) && (
                    <div className="hidden lg:flex items-center gap-2">
                      {server.cpu && (
                        <span className="rounded-md bg-muted/50 px-2 py-0.5 text-[10px] text-muted-foreground/60">{server.cpu}</span>
                      )}
                      {server.ram && (
                        <span className="rounded-md bg-muted/50 px-2 py-0.5 text-[10px] text-muted-foreground/60">{server.ram}</span>
                      )}
                      {server.disk && (
                        <span className="rounded-md bg-muted/50 px-2 py-0.5 text-[10px] text-muted-foreground/60">{server.disk}</span>
                      )}
                    </div>
                  )}

                  {/* Cost + Expiry */}
                  <div className="hidden sm:flex flex-col items-end gap-0.5">
                    {server.monthly_cost !== null && (
                      <span className="text-xs font-medium text-muted-foreground">
                        ${server.monthly_cost}/mo
                      </span>
                    )}
                    {server.expiry_date && (
                      <span className={cn(
                        'text-[10px]',
                        isExpiringSoon(server.expiry_date) ? 'text-amber-400' : 'text-muted-foreground/40'
                      )}>
                        {t`Exp`} {new Date(server.expiry_date).toLocaleDateString()}
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
                    {server.ssh_user && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        onClick={() => handleCopySsh(server)}
                        title={t`Copy SSH command`}
                      >
                        <Terminal size={14} />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-foreground"
                      onClick={() => handleCopyIp(server.ip_address)}
                      title={t`Copy IP`}
                    >
                      <Copy size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-error"
                      onClick={() => setDeletingServer(server)}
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
        <Dialog open={!!deletingServer} onOpenChange={(open) => !open && setDeletingServer(null)}>
          <DialogContent className="max-w-sm gap-0 overflow-hidden p-0">
            <div className="px-5 pt-5 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-error/10">
                  <Trash size={18} weight="duotone" className="text-error" />
                </div>
                <div>
                  <DialogTitle>{t`Delete Server`}</DialogTitle>
                  <p className="text-muted-foreground/60 mt-0.5 text-xs">{deletingServer?.name}</p>
                </div>
              </div>
              <p className="text-muted-foreground mt-4 text-sm">
                {t`This will permanently remove this server. Domains linked to it will be unlinked.`}
              </p>
            </div>
            <div className="flex justify-end gap-2 border-t border-border/30 bg-muted/5 px-5 py-3">
              <Button variant="ghost" size="sm" onClick={() => setDeletingServer(null)}>{t`Cancel`}</Button>
              <Button variant="destructive" size="sm" onClick={handleDelete} disabled={deleteServer.isPending} className="gap-1.5">
                <Trash size={12} />
                {deleteServer.isPending ? t`Deleting...` : t`Delete Server`}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {workspaceId && (
          <AddServerDialog open={showAdd} onOpenChange={setShowAdd} workspaceId={workspaceId} />
        )}
      </div>
    </PageTransition>
  );
};

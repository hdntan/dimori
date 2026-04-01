import { useState } from 'react';
import { t, Trans } from '@lingui/macro';
import { Desktop, FolderSimple, Globe, Key, MagnifyingGlass, UsersThree, X } from '@phosphor-icons/react';
import { BriefcaseIcon } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router';

import { Badge } from '@frontend/components/Badge';
import { EmptyState } from '@frontend/components/EmptyState';
import { PageTransition } from '@frontend/components/PageTransition';
import { useSearch } from '@frontend/hooks/useSearch';
import { useAuthStore } from '@frontend/stores/auth';

const STATUS_BADGE_VARIANT: Record<string, 'success' | 'primary' | 'warning' | 'secondary'> = {
  ACTIVE: 'success',
  COMPLETED: 'primary',
  ON_HOLD: 'warning',
  ARCHIVED: 'secondary',
};

const ROLE_BADGE_VARIANT: Record<string, 'primary' | 'warning' | 'secondary'> = {
  OWNER: 'primary',
  ADMIN: 'warning',
  MEMBER: 'secondary',
};

function highlightMatch(text: string, query: string) {
  if (!query || query.length < 2) return text;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <span className="bg-primary/20 text-primary rounded px-0.5 font-semibold">
        {text.slice(idx, idx + query.length)}
      </span>
      {text.slice(idx + query.length)}
    </>
  );
}

function ResultSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3].map((i) => (
        <div key={i} className="flex items-center gap-3 rounded-lg border border-border p-3">
          <div className="h-8 w-8 animate-pulse rounded-lg bg-muted" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SearchPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const workspaceId = user?.workspaceId;

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('');

  const { data, isLoading } = useSearch(workspaceId, query, {
    type: typeFilter !== 'all' ? typeFilter : undefined,
    status: statusFilter || undefined,
  });

  const showStatusFilter = typeFilter === 'all' || typeFilter === 'projects';

  const totalResults =
    (data?.projects?.length ?? 0) +
    (data?.services?.length ?? 0) +
    (data?.members?.length ?? 0) +
    (data?.envKeys?.length ?? 0) +
    (data?.servers?.length ?? 0) +
    (data?.domains?.length ?? 0);

  return (
    <PageTransition>
      <div className="mx-auto max-w-3xl space-y-6 pb-8">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-2xl font-bold tracking-tight">
            <Trans>Search</Trans>
          </h1>
          {query.length >= 2 && !isLoading && data && totalResults > 0 && (
            <motion.span
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-muted-foreground text-sm"
            >
              {totalResults} {totalResults === 1 ? t`result` : t`results`}
            </motion.span>
          )}
        </div>

        {/* Search input */}
        <div className="relative">
          <MagnifyingGlass
            size={18}
            className="text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t`Search projects, services, members, env keys...`}
            className="border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-12 w-full rounded-lg border px-4 py-3 pl-11 text-sm focus-visible:outline-none focus-visible:ring-2"
          />
          <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center gap-2">
            {isLoading && query.length >= 2 && (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-primary" />
            )}
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Filter row */}
        <div className="flex items-center gap-3">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="border-border bg-background text-sm rounded-md border px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary h-9"
          >
            <option value="all">{t`All`}</option>
            <option value="projects">{t`Projects`}</option>
            <option value="services">{t`Services`}</option>
            <option value="members">{t`Members`}</option>
            <option value="envKeys">{t`Env Keys`}</option>
            <option value="servers">{t`Servers`}</option>
            <option value="domains">{t`Domains`}</option>
          </select>

          {showStatusFilter && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border-border bg-background text-sm rounded-md border px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary h-9"
            >
              <option value="">{t`Any status`}</option>
              <option value="ACTIVE">{t`Active`}</option>
              <option value="COMPLETED">{t`Completed`}</option>
              <option value="ON_HOLD">{t`On Hold`}</option>
              <option value="ARCHIVED">{t`Archived`}</option>
            </select>
          )}
        </div>

        {/* Results */}
        {query.length < 2 ? (
          <EmptyState
            icon={MagnifyingGlass}
            title={t`Start typing to search`}
            description={t`Enter at least 2 characters to search across your workspace.`}
          />
        ) : isLoading ? (
          <ResultSkeleton />
        ) : totalResults === 0 ? (
          <EmptyState
            icon={MagnifyingGlass}
            title={t`No results found`}
            description={t`Try a different search term or adjust your filters.`}
          />
        ) : (
          <div className="space-y-6">
            {/* Projects */}
            {data?.projects && data.projects.length > 0 && (
              <section>
                <h2 className="text-muted-foreground mb-2 text-xs font-semibold uppercase tracking-wider">
                  <Trans>Projects</Trans> &mdash; {data.projects.length}
                </h2>
                <div className="space-y-1">
                  {data.projects.map((project, i) => (
                    <motion.button
                      key={project.id}
                      type="button"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      onClick={() => navigate(`/dashboard/projects/${project.id}`)}
                      className="flex w-full items-center gap-3 rounded-lg border border-border p-3 text-left transition-colors hover:bg-muted"
                    >
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <BriefcaseIcon size={16} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {highlightMatch(project.name, query)}
                        </p>
                        {project.description && (
                          <p className="text-muted-foreground truncate text-xs">
                            {highlightMatch(project.description, query)}
                          </p>
                        )}
                      </div>
                      <Badge variant={STATUS_BADGE_VARIANT[project.status] ?? 'secondary'} outline className="shrink-0">
                        {project.status}
                      </Badge>
                    </motion.button>
                  ))}
                </div>
              </section>
            )}

            {/* Services */}
            {data?.services && data.services.length > 0 && (
              <section>
                <h2 className="text-muted-foreground mb-2 text-xs font-semibold uppercase tracking-wider">
                  <Trans>Services</Trans> &mdash; {data.services.length}
                </h2>
                <div className="space-y-1">
                  {data.services.map((service, i) => (
                    <motion.button
                      key={service.id}
                      type="button"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      onClick={() => navigate(`/dashboard/projects/${service.projectId}`)}
                      className="flex w-full items-center gap-3 rounded-lg border border-border p-3 text-left transition-colors hover:bg-muted"
                    >
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <FolderSimple size={16} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {highlightMatch(service.name, query)}
                        </p>
                        <p className="text-muted-foreground truncate text-xs">
                          {service.projectName} &middot; {service.type}
                        </p>
                      </div>
                    </motion.button>
                  ))}
                </div>
              </section>
            )}

            {/* Members */}
            {data?.members && data.members.length > 0 && (
              <section>
                <h2 className="text-muted-foreground mb-2 text-xs font-semibold uppercase tracking-wider">
                  <Trans>Members</Trans> &mdash; {data.members.length}
                </h2>
                <div className="space-y-1">
                  {data.members.map((member, i) => (
                    <motion.div
                      key={member.userId}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="flex w-full items-center gap-3 rounded-lg border border-border p-3"
                    >
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">
                        {(member.displayName || member.username || '?')[0].toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {highlightMatch(member.displayName || member.username, query)}
                        </p>
                        {member.displayName && (
                          <p className="text-muted-foreground truncate text-xs">
                            @{highlightMatch(member.username, query)}
                          </p>
                        )}
                      </div>
                      <Badge variant={ROLE_BADGE_VARIANT[member.role] ?? 'secondary'} outline>
                        {member.role}
                      </Badge>
                    </motion.div>
                  ))}
                </div>
              </section>
            )}

            {/* Env Keys */}
            {data?.envKeys && data.envKeys.length > 0 && (
              <section>
                <h2 className="text-muted-foreground mb-2 text-xs font-semibold uppercase tracking-wider">
                  <Trans>Env Keys</Trans> &mdash; {data.envKeys.length}
                </h2>
                <div className="space-y-1">
                  {data.envKeys.map((envKey, i) => (
                    <motion.button
                      key={`${envKey.serviceId}-${envKey.key}-${envKey.environment}`}
                      type="button"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      onClick={() => navigate(`/dashboard/projects/${envKey.projectId}`)}
                      className="flex w-full items-center gap-3 rounded-lg border border-border p-3 text-left transition-colors hover:bg-muted"
                    >
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Key size={16} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-mono text-sm font-medium">
                          {highlightMatch(envKey.key, query)}
                        </p>
                        <p className="text-muted-foreground truncate text-xs">
                          {envKey.serviceName} &middot; {envKey.projectName} &middot; {envKey.environment}
                        </p>
                      </div>
                    </motion.button>
                  ))}
                </div>
              </section>
            )}

            {/* Servers */}
            {data?.servers && data.servers.length > 0 && (
              <section>
                <h2 className="text-muted-foreground mb-2 text-xs font-semibold uppercase tracking-wider">
                  <Trans>Servers</Trans> &mdash; {data.servers.length}
                </h2>
                <div className="space-y-1">
                  {data.servers.map((server, i) => (
                    <motion.button
                      key={server.id}
                      type="button"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      onClick={() => navigate('/dashboard/servers')}
                      className="flex w-full items-center gap-3 rounded-lg border border-border p-3 text-left transition-colors hover:bg-muted"
                    >
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/10 text-violet-400">
                        <Desktop size={16} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {highlightMatch(server.name, query)}
                        </p>
                        <p className="text-muted-foreground truncate text-xs">
                          <span className="font-mono">{server.ip_address}</span> &middot; {server.provider}
                          {server.region ? ` · ${server.region}` : ''}
                        </p>
                      </div>
                      <Badge variant={server.status === 'ACTIVE' ? 'success' : 'secondary'} className="text-[10px] px-1.5 py-0 shrink-0">
                        {server.status}
                      </Badge>
                    </motion.button>
                  ))}
                </div>
              </section>
            )}

            {/* Domains */}
            {data?.domains && data.domains.length > 0 && (
              <section>
                <h2 className="text-muted-foreground mb-2 text-xs font-semibold uppercase tracking-wider">
                  <Trans>Domains</Trans> &mdash; {data.domains.length}
                </h2>
                <div className="space-y-1">
                  {data.domains.map((domain, i) => (
                    <motion.button
                      key={domain.id}
                      type="button"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      onClick={() => navigate('/dashboard/domains')}
                      className="flex w-full items-center gap-3 rounded-lg border border-border p-3 text-left transition-colors hover:bg-muted"
                    >
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
                        <Globe size={16} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {highlightMatch(domain.domain_name, query)}
                        </p>
                        <p className="text-muted-foreground truncate text-xs">
                          {domain.registrar || t`No registrar`}
                          {domain.dns_provider ? ` · DNS: ${domain.dns_provider}` : ''}
                        </p>
                      </div>
                      <Badge
                        variant={domain.ssl_status === 'ACTIVE' ? 'success' : domain.ssl_status === 'EXPIRED' ? 'error' : 'secondary'}
                        className="text-[10px] px-1.5 py-0 shrink-0"
                      >
                        {domain.ssl_status === 'ACTIVE' ? 'SSL' : domain.ssl_status === 'EXPIRED' ? 'SSL Expired' : 'No SSL'}
                      </Badge>
                    </motion.button>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </PageTransition>
  );
}

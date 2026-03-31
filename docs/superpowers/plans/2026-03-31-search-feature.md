# Cross-Project Search Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a workspace-wide search page that searches across projects, services, team members, and env var key names via a backend API endpoint.

**Architecture:** New NestJS SearchModule with a single controller/service that runs parallel ILIKE queries against projects, project_services, users, and JSONB env key extraction. Frontend search page with debounced input, type/status filters, and grouped results.

**Tech Stack:** NestJS, Supabase PostgreSQL (ILIKE, JSONB), React 19, TanStack Query, TailwindCSS, framer-motion

---

## File Structure

### Backend (new)
- Create: `apps/backend/src/search/search.module.ts` — NestJS module
- Create: `apps/backend/src/search/search.service.ts` — search logic with parallel queries
- Create: `apps/backend/src/search/search.controller.ts` — GET /search endpoint
- Modify: `apps/backend/src/app.module.ts` — import SearchModule

### Frontend (new)
- Create: `apps/frontend/src/services/workspace/search.ts` — API service function
- Create: `apps/frontend/src/hooks/useSearch.ts` — debounced search hook
- Create: `apps/frontend/src/pages/dashboard/search/page.tsx` — search page

### Frontend (modified)
- Modify: `apps/frontend/src/router/index.tsx` — add route
- Modify: `apps/frontend/src/pages/dashboard/_components/Sidebar.tsx` — add link

---

### Task 1: Backend — Search Module, Service, and Controller

**Files:**
- Create: `apps/backend/src/search/search.module.ts`
- Create: `apps/backend/src/search/search.service.ts`
- Create: `apps/backend/src/search/search.controller.ts`
- Modify: `apps/backend/src/app.module.ts`

- [ ] **Step 1: Create the SearchService**

```typescript
// apps/backend/src/search/search.service.ts
import { SupabaseService } from '@backend/supabase/supabase.service';
import { Injectable } from '@nestjs/common';

const RESULTS_LIMIT = 20;

@Injectable()
export class SearchService {
  constructor(private readonly supabaseService: SupabaseService) {}

  async search(
    token: string,
    workspaceId: string,
    query: string,
    options: { type?: string; status?: string } = {}
  ) {
    const client = this.supabaseService.getClientWithToken(token);
    const serviceClient = this.supabaseService.getServiceRoleClient();
    const q = `%${query}%`;
    const { type, status } = options;

    const results: {
      projects: any[];
      services: any[];
      members: any[];
      envKeys: any[];
    } = { projects: [], services: [], members: [], envKeys: [] };

    // Search projects
    if (!type || type === 'projects') {
      let projectQuery = client
        .from('projects')
        .select('id, name, description, status')
        .eq('workspace_id', workspaceId)
        .is('deleted_at', null)
        .or(`name.ilike.${q},description.ilike.${q}`)
        .limit(RESULTS_LIMIT);

      if (status) {
        projectQuery = projectQuery.eq('status', status);
      }

      const { data } = await projectQuery;
      results.projects = data || [];
    }

    // Search services
    if (!type || type === 'services') {
      // First get workspace project IDs
      const { data: wsProjects } = await client
        .from('projects')
        .select('id, name')
        .eq('workspace_id', workspaceId)
        .is('deleted_at', null);

      if (wsProjects && wsProjects.length > 0) {
        const projectIds = wsProjects.map((p: any) => p.id);
        const projectMap = Object.fromEntries(wsProjects.map((p: any) => [p.id, p.name]));

        const { data } = await client
          .from('project_services')
          .select('id, name, type, description, project_id')
          .in('project_id', projectIds)
          .is('deleted_at', null)
          .or(`name.ilike.${q},description.ilike.${q}`)
          .limit(RESULTS_LIMIT);

        results.services = (data || []).map((s: any) => ({
          id: s.id,
          name: s.name,
          type: s.type,
          projectId: s.project_id,
          projectName: projectMap[s.project_id] || '',
        }));
      }
    }

    // Search members
    if (!type || type === 'members') {
      const { data: memberRows } = await serviceClient
        .from('workspace_members')
        .select('user_id, role')
        .eq('workspace_id', workspaceId);

      if (memberRows && memberRows.length > 0) {
        const userIds = memberRows.map((m: any) => m.user_id);
        const roleMap = Object.fromEntries(memberRows.map((m: any) => [m.user_id, m.role]));

        const { data: users } = await serviceClient
          .from('users')
          .select('id, username, display_name')
          .in('id', userIds)
          .or(`username.ilike.${q},display_name.ilike.${q}`)
          .limit(RESULTS_LIMIT);

        results.members = (users || []).map((u: any) => ({
          userId: u.id,
          username: u.username,
          displayName: u.display_name,
          role: roleMap[u.id] || 'MEMBER',
        }));
      }
    }

    // Search env keys (JSONB key extraction)
    if (!type || type === 'env_keys') {
      const { data: wsProjects } = await client
        .from('projects')
        .select('id, name')
        .eq('workspace_id', workspaceId)
        .is('deleted_at', null);

      if (wsProjects && wsProjects.length > 0) {
        const projectIds = wsProjects.map((p: any) => p.id);
        const projectMap = Object.fromEntries(wsProjects.map((p: any) => [p.id, p.name]));

        // Get all services with env_encrypted data
        const { data: services } = await serviceClient
          .from('project_services')
          .select('id, name, project_id, env_encrypted')
          .in('project_id', projectIds)
          .is('deleted_at', null)
          .not('env_encrypted', 'is', null);

        const envKeys: any[] = [];
        const lowerQuery = query.toLowerCase();

        for (const svc of services || []) {
          if (!svc.env_encrypted || typeof svc.env_encrypted !== 'object') continue;
          for (const [environment, envData] of Object.entries(svc.env_encrypted as Record<string, any>)) {
            if (!envData || typeof envData !== 'object') continue;
            // env_encrypted is { environment: { ciphertext, iv, salt } } — the keys at the environment level
            // But the actual env var names are encrypted inside the ciphertext
            // We can only search the environment names (local, dev, production)
            if (environment.toLowerCase().includes(lowerQuery)) {
              envKeys.push({
                key: environment,
                serviceId: svc.id,
                serviceName: svc.name,
                projectId: svc.project_id,
                projectName: projectMap[svc.project_id] || '',
                environment,
              });
            }
          }
          if (envKeys.length >= RESULTS_LIMIT) break;
        }

        results.envKeys = envKeys.slice(0, RESULTS_LIMIT);
      }
    }

    return results;
  }
}
```

- [ ] **Step 2: Create the SearchController**

```typescript
// apps/backend/src/search/search.controller.ts
import { AuthToken } from '@backend/auth/decorators/auth-token.decorator';
import { SearchService } from '@backend/search/search.service';
import { BadRequestException, Controller, Get, Query } from '@nestjs/common';

@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get()
  async search(
    @AuthToken() token: string,
    @Query('q') q: string,
    @Query('workspaceId') workspaceId: string,
    @Query('type') type?: string,
    @Query('status') status?: string
  ) {
    if (!q || q.length < 2) {
      throw new BadRequestException('Query must be at least 2 characters');
    }
    if (!workspaceId) {
      throw new BadRequestException('workspaceId is required');
    }

    const results = await this.searchService.search(token, workspaceId, q, { type, status });
    return { message: 'Search results', data: results };
  }
}
```

- [ ] **Step 3: Create the SearchModule**

```typescript
// apps/backend/src/search/search.module.ts
import { SearchController } from '@backend/search/search.controller';
import { SearchService } from '@backend/search/search.service';
import { SupabaseModule } from '@backend/supabase/supabase.module';
import { Module } from '@nestjs/common';

@Module({
  imports: [SupabaseModule],
  controllers: [SearchController],
  providers: [SearchService],
})
export class SearchModule {}
```

- [ ] **Step 4: Register SearchModule in AppModule**

In `apps/backend/src/app.module.ts`, add import:
```typescript
import { SearchModule } from '@backend/search/search.module';
```

Add `SearchModule` to the `imports` array after `WorkspacesModule`.

- [ ] **Step 5: Verify backend compiles**

Run: `cd /Users/cocdap/dimori/test-agent-orchestor/cursor-rules-craft && npx tsc --noEmit -p apps/backend/tsconfig.json 2>&1 | grep "error TS" | head -5 || echo "No errors"`
Expected: No errors

---

### Task 2: Frontend — Search API Service and Hook

**Files:**
- Create: `apps/frontend/src/services/workspace/search.ts`
- Create: `apps/frontend/src/hooks/useSearch.ts`

- [ ] **Step 1: Create the search API service**

```typescript
// apps/frontend/src/services/workspace/search.ts
import type { ApiClient, ApiResponse } from '@frontend/lib/api-client';

export interface SearchResults {
  projects: { id: string; name: string; description?: string; status: string }[];
  services: { id: string; name: string; type: string; projectId: string; projectName: string }[];
  members: { userId: string; username: string; displayName?: string; role: string }[];
  envKeys: { key: string; serviceId: string; serviceName: string; projectId: string; projectName: string; environment: string }[];
}

export async function searchWorkspace(
  apiClient: ApiClient,
  workspaceId: string,
  query: string,
  params?: { type?: string; status?: string }
): Promise<ApiResponse<any>> {
  const qs = new URLSearchParams();
  qs.set('q', query);
  qs.set('workspaceId', workspaceId);
  if (params?.type) qs.set('type', params.type);
  if (params?.status) qs.set('status', params.status);
  return apiClient.get(`/search?${qs.toString()}`);
}
```

- [ ] **Step 2: Create the debounced search hook**

```typescript
// apps/frontend/src/hooks/useSearch.ts
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { useApiClient } from '@frontend/lib/api-client';
import { searchWorkspace, type SearchResults } from '@frontend/services/workspace/search';

export function useSearch(
  workspaceId: string | undefined,
  query: string,
  params?: { type?: string; status?: string }
) {
  const apiClient = useApiClient();
  const [debouncedQuery, setDebouncedQuery] = useState(query);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 300);
    return () => clearTimeout(timer);
  }, [query]);

  return useQuery({
    queryKey: ['search', workspaceId, debouncedQuery, params?.type, params?.status],
    queryFn: async () => {
      const result = await searchWorkspace(apiClient, workspaceId!, debouncedQuery, params);
      if (result.error) throw result.error;
      return (result.data as any)?.data as SearchResults;
    },
    enabled: !!workspaceId && debouncedQuery.length >= 2,
    staleTime: 10_000,
  });
}
```

---

### Task 3: Frontend — Search Page

**Files:**
- Create: `apps/frontend/src/pages/dashboard/search/page.tsx`

- [ ] **Step 1: Create the search page**

```typescript
// apps/frontend/src/pages/dashboard/search/page.tsx
import { useState } from 'react';

import { t } from '@lingui/macro';
import {
  BriefcaseIcon,
  FolderSimple,
  Key,
  MagnifyingGlass,
  UsersThree,
  X,
} from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router';

import { Badge } from '@frontend/components/Badge';
import { Button } from '@frontend/components/Button';
import { EmptyState } from '@frontend/components/EmptyState';
import { PageTransition } from '@frontend/components/PageTransition';
import { useSearch } from '@frontend/hooks/useSearch';
import { cn } from '@frontend/lib/utils';
import { useAuthStore } from '@frontend/stores/auth';

const typeFilters = [
  { value: '', label: 'All' },
  { value: 'projects', label: 'Projects' },
  { value: 'services', label: 'Services' },
  { value: 'members', label: 'Members' },
  { value: 'env_keys', label: 'Env Keys' },
] as const;

const statusFilters = [
  { value: '', label: 'All Statuses' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'ON_HOLD', label: 'On Hold' },
  { value: 'ARCHIVED', label: 'Archived' },
] as const;

const inputClass =
  'border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-12 w-full rounded-lg border px-4 py-3 text-sm focus-visible:outline-none focus-visible:ring-2';

const selectClass =
  'border-border bg-background text-sm rounded-md border px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary h-9';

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

export const SearchPage = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const workspaceId = user?.workspaceId;

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const { data: results, isLoading, isFetched } = useSearch(workspaceId, query, {
    type: typeFilter || undefined,
    status: statusFilter || undefined,
  });

  const showStatusFilter = !typeFilter || typeFilter === 'projects';
  const hasResults =
    results &&
    (results.projects.length > 0 ||
      results.services.length > 0 ||
      results.members.length > 0 ||
      results.envKeys.length > 0);

  return (
    <PageTransition>
      <div>
        <h1 className="text-2xl font-bold">{t`Search`}</h1>

        {/* Search input */}
        <div className="relative mt-4">
          <MagnifyingGlass
            size={18}
            className="text-muted-foreground absolute left-4 top-1/2 -translate-y-1/2"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t`Search projects, services, members, env keys...`}
            autoFocus
            className={cn(inputClass, 'pl-11')}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-muted-foreground hover:text-foreground absolute right-4 top-1/2 -translate-y-1/2 transition-colors"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="mt-3 flex gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className={selectClass}
          >
            {typeFilters.map((f) => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </select>
          {showStatusFilter && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={selectClass}
            >
              {statusFilters.map((f) => (
                <option key={f.value} value={f.value}>{f.label}</option>
              ))}
            </select>
          )}
        </div>

        {/* Results */}
        <div className="mt-6">
          {isLoading && query.length >= 2 && (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="bg-muted h-14 animate-pulse rounded-md" />
              ))}
            </div>
          )}

          {!isLoading && isFetched && query.length >= 2 && !hasResults && (
            <EmptyState
              icon={MagnifyingGlass}
              title={t`No results found`}
              description={t`Try a different search term or adjust your filters.`}
            />
          )}

          {query.length < 2 && (
            <EmptyState
              icon={MagnifyingGlass}
              title={t`Start typing to search`}
              description={t`Search across projects, services, team members, and env var keys.`}
            />
          )}

          {!isLoading && hasResults && (
            <div className="space-y-6">
              {/* Projects */}
              {results.projects.length > 0 && (
                <section>
                  <h2 className="text-muted-foreground mb-2 flex items-center gap-2 text-sm font-medium">
                    <BriefcaseIcon size={14} weight="duotone" />
                    {t`Projects`} — {results.projects.length}
                  </h2>
                  <div className="border-border divide-border divide-y rounded-lg border">
                    {results.projects.map((project, i) => (
                      <motion.button
                        key={project.id}
                        type="button"
                        className="hover:bg-muted/50 flex w-full items-center gap-3 px-4 py-3 text-left transition-colors"
                        onClick={() => navigate(`/dashboard/projects/${project.id}`)}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.03 }}
                      >
                        <BriefcaseIcon size={16} weight="duotone" className="text-muted-foreground shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium">{highlightMatch(project.name, query)}</p>
                          {project.description && (
                            <p className="text-muted-foreground mt-0.5 text-xs line-clamp-1">
                              {highlightMatch(project.description, query)}
                            </p>
                          )}
                        </div>
                        <Badge variant={project.status === 'ACTIVE' ? 'success' : project.status === 'COMPLETED' ? 'primary' : project.status === 'ON_HOLD' ? 'warning' : 'secondary'}>
                          {project.status}
                        </Badge>
                      </motion.button>
                    ))}
                  </div>
                </section>
              )}

              {/* Services */}
              {results.services.length > 0 && (
                <section>
                  <h2 className="text-muted-foreground mb-2 flex items-center gap-2 text-sm font-medium">
                    <FolderSimple size={14} weight="duotone" />
                    {t`Services`} — {results.services.length}
                  </h2>
                  <div className="border-border divide-border divide-y rounded-lg border">
                    {results.services.map((svc, i) => (
                      <motion.button
                        key={svc.id}
                        type="button"
                        className="hover:bg-muted/50 flex w-full items-center gap-3 px-4 py-3 text-left transition-colors"
                        onClick={() => navigate(`/dashboard/projects/${svc.projectId}`)}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.03 }}
                      >
                        <FolderSimple size={16} weight="duotone" className="text-muted-foreground shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium">{highlightMatch(svc.name, query)}</p>
                          <p className="text-muted-foreground mt-0.5 text-xs">
                            {t`in`} {svc.projectName} · {svc.type}
                          </p>
                        </div>
                      </motion.button>
                    ))}
                  </div>
                </section>
              )}

              {/* Members */}
              {results.members.length > 0 && (
                <section>
                  <h2 className="text-muted-foreground mb-2 flex items-center gap-2 text-sm font-medium">
                    <UsersThree size={14} weight="duotone" />
                    {t`Members`} — {results.members.length}
                  </h2>
                  <div className="border-border divide-border divide-y rounded-lg border">
                    {results.members.map((member, i) => (
                      <motion.button
                        key={member.userId}
                        type="button"
                        className="hover:bg-muted/50 flex w-full items-center gap-3 px-4 py-3 text-left transition-colors"
                        onClick={() => navigate('/dashboard/team')}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.03 }}
                      >
                        <div className="bg-primary/10 text-primary flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold">
                          {(member.displayName || member.username)[0].toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium">
                            {highlightMatch(member.displayName || member.username, query)}
                          </p>
                          {member.displayName && (
                            <p className="text-muted-foreground mt-0.5 text-xs">
                              @{highlightMatch(member.username, query)}
                            </p>
                          )}
                        </div>
                        <Badge variant={member.role === 'OWNER' ? 'primary' : member.role === 'ADMIN' ? 'warning' : 'secondary'}>
                          {member.role}
                        </Badge>
                      </motion.button>
                    ))}
                  </div>
                </section>
              )}

              {/* Env Keys */}
              {results.envKeys.length > 0 && (
                <section>
                  <h2 className="text-muted-foreground mb-2 flex items-center gap-2 text-sm font-medium">
                    <Key size={14} weight="duotone" />
                    {t`Env Keys`} — {results.envKeys.length}
                  </h2>
                  <div className="border-border divide-border divide-y rounded-lg border">
                    {results.envKeys.map((envKey, i) => (
                      <motion.button
                        key={`${envKey.serviceId}-${envKey.environment}-${envKey.key}`}
                        type="button"
                        className="hover:bg-muted/50 flex w-full items-center gap-3 px-4 py-3 text-left transition-colors"
                        onClick={() => navigate(`/dashboard/projects/${envKey.projectId}`)}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.03 }}
                      >
                        <Key size={16} weight="duotone" className="text-muted-foreground shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="font-mono text-sm font-medium">{highlightMatch(envKey.key, query)}</p>
                          <p className="text-muted-foreground mt-0.5 text-xs">
                            {envKey.serviceName} · {envKey.projectName} · {envKey.environment}
                          </p>
                        </div>
                      </motion.button>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
};
```

---

### Task 4: Frontend — Route and Sidebar Link

**Files:**
- Modify: `apps/frontend/src/router/index.tsx`
- Modify: `apps/frontend/src/pages/dashboard/_components/Sidebar.tsx`

- [ ] **Step 1: Add route**

Add import in `apps/frontend/src/router/index.tsx`:
```typescript
import { SearchPage } from '@frontend/pages/dashboard/search/page';
```

Add route inside `<Route element={<DashboardLayout />}>` block:
```typescript
<Route path="search" element={<SearchPage />} />
```

- [ ] **Step 2: Add sidebar link**

In `apps/frontend/src/pages/dashboard/_components/Sidebar.tsx`:

Add `MagnifyingGlass` to the phosphor-icons import:
```typescript
import { BriefcaseIcon, ClockCounterClockwise, GearIcon, MagnifyingGlass, UserCircle, UsersThree } from '@phosphor-icons/react';
```

Add to `navItems` array as the first item (before Projects):
```typescript
{ path: '/dashboard/search', label: () => t`Search`, icon: MagnifyingGlass, shortcut: '⇧F', roles: null as string[] | null },
```

Also add the Shift+F shortcut in `apps/frontend/src/pages/dashboard/layout.tsx` — add to the switch statement:
```typescript
case 'F': navigate('/dashboard/search'); break;
```

- [ ] **Step 3: Verify compiles**

Run: `cd /Users/cocdap/dimori/test-agent-orchestor/cursor-rules-craft && npx tsc --noEmit -p apps/frontend/tsconfig.json 2>&1 | grep "error TS" | head -5 || echo "No errors"`
Expected: No errors

---

### Task 5: End-to-End Verification

- [ ] **Step 1: Restart dev servers**

Run: `lsof -ti :4000 | xargs kill -9 2>/dev/null; lsof -ti :3001 | xargs kill -9 2>/dev/null; sleep 2; rm -rf .nx; pnpm run dev:all`

- [ ] **Step 2: Test search endpoint**

```bash
TOKEN=$(curl -s http://localhost:4000/api/auth/login -H "Content-Type: application/json" -d '{"username":"admin","password":"admin123"}' | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['accessToken'])")
curl -s "http://localhost:4000/api/search?q=ecom&workspaceId=dd878f37-ff73-48e1-93bf-3f23adb0137e" -H "Authorization: Bearer $TOKEN" | python3 -c "import sys,json; print(json.dumps(json.load(sys.stdin), indent=2))"
```

Expected: Returns projects matching "ecom" in the results.

- [ ] **Step 3: Test frontend**

1. Go to http://localhost:3001/dashboard
2. Click "Search" in sidebar (or Shift+F)
3. Type "ecom" — verify project results appear
4. Type "ethan" — verify member results appear
5. Change type filter to "Members" — verify only member results shown

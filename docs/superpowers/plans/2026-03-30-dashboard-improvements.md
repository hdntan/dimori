# Dashboard Improvements Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add password change page, dashboard homepage with stats and activity, dedicated activity log for admins, and beautify the Kanban board with dark glass-morphism aesthetic.

**Architecture:** Four independent features implemented sequentially. Feature 1 is frontend-only. Feature 2 adds a backend workspace-wide activity endpoint reused by Feature 3. Feature 4 is a visual overhaul of the existing Kanban component.

**Tech Stack:** NestJS, Supabase PostgreSQL, React 19, TanStack Query, Zustand, TailwindCSS, Radix UI, framer-motion, dayjs, @dnd-kit

---

## File Structure

### Feature 1: Password Change
- Create: `apps/frontend/src/pages/dashboard/account/page.tsx`
- Modify: `apps/frontend/src/router/index.tsx`
- Modify: `apps/frontend/src/pages/dashboard/_components/Sidebar.tsx`

### Feature 2: Dashboard Homepage
- Create: `apps/frontend/src/pages/dashboard/home/page.tsx`
- Create: `apps/frontend/src/hooks/useActivity.ts`
- Create: `apps/frontend/src/services/workspace/activity.ts`
- Modify: `apps/backend/src/activity/activity.controller.ts`
- Modify: `apps/backend/src/activity/activity.service.ts`
- Modify: `apps/frontend/src/router/index.tsx`

### Feature 3: Activity Log UI
- Create: `apps/frontend/src/pages/dashboard/activity/page.tsx`
- Modify: `apps/frontend/src/router/index.tsx`
- Modify: `apps/frontend/src/pages/dashboard/_components/Sidebar.tsx`

### Feature 4: Beautify Kanban Board
- Modify: `apps/frontend/src/pages/dashboard/projects/_components/KanbanBoard.tsx`

---

## Feature 1: Password Change Flow

### Task 1: Account Page with Password Change Form

**Files:**
- Create: `apps/frontend/src/pages/dashboard/account/page.tsx`

- [ ] **Step 1: Create the Account page**

```typescript
import { useState } from 'react';

import { t } from '@lingui/macro';
import { CheckCircle, WarningCircle } from '@phosphor-icons/react';
import { motion, AnimatePresence } from 'framer-motion';

import { Button } from '@frontend/components/Button';
import { useApiClient } from '@frontend/lib/api-client';

const inputClass =
  'border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2';

export const AccountPage = () => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const apiClient = useApiClient();

  const passwordsMatch = newPassword === confirmPassword;
  const canSubmit =
    currentPassword.length > 0 &&
    newPassword.length >= 8 &&
    passwordsMatch &&
    status !== 'loading';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setStatus('loading');
    setErrorMessage('');

    const result = await apiClient.post('/auth/change-password', {
      currentPassword,
      newPassword,
    });

    if (result.error) {
      setStatus('error');
      setErrorMessage(result.error.message || t`Failed to change password`);
    } else {
      setStatus('success');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setStatus('idle'), 3000);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">{t`Account`}</h1>

      <div className="border-border mt-6 rounded-lg border p-6">
        <h2 className="text-lg font-semibold">{t`Change Password`}</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          {t`Update your password. Must be at least 8 characters.`}
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">{t`Current Password`}</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              className={inputClass}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">{t`New Password`}</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={8}
              className={inputClass}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">{t`Confirm New Password`}</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className={inputClass}
            />
            {confirmPassword && !passwordsMatch && (
              <p className="text-error text-xs">{t`Passwords do not match`}</p>
            )}
          </div>

          <AnimatePresence>
            {status === 'success' && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-2 rounded-md bg-success/10 p-3 text-sm text-success"
              >
                <CheckCircle size={16} weight="fill" />
                {t`Password changed successfully`}
              </motion.div>
            )}
            {status === 'error' && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-center gap-2 rounded-md bg-error/10 p-3 text-sm text-error"
              >
                <WarningCircle size={16} weight="fill" />
                {errorMessage}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex justify-end">
            <Button type="submit" disabled={!canSubmit}>
              {status === 'loading' ? t`Saving...` : t`Change Password`}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
```

- [ ] **Step 2: Verify it compiles**

Run: `npx tsc --noEmit -p apps/frontend/tsconfig.json 2>&1 | grep "account/page" || echo "No errors"`
Expected: No errors

---

### Task 2: Add Account Route and Sidebar Link

**Files:**
- Modify: `apps/frontend/src/router/index.tsx`
- Modify: `apps/frontend/src/pages/dashboard/_components/Sidebar.tsx`

- [ ] **Step 1: Add route in router**

Add import at top of `apps/frontend/src/router/index.tsx`:
```typescript
import { AccountPage } from '@frontend/pages/dashboard/account/page';
```

Add route inside `<Route element={<DashboardLayout />}>` block, after the settings route:
```typescript
<Route path="account" element={<AccountPage />} />
```

- [ ] **Step 2: Add Account link to Sidebar**

In `apps/frontend/src/pages/dashboard/_components/Sidebar.tsx`:

Add `UserCircle` to the phosphor-icons import:
```typescript
import { BriefcaseIcon, GearIcon, UserCircle, UsersThree } from '@phosphor-icons/react';
```

Add to the `navItems` array (after Settings):
```typescript
{ path: '/dashboard/account', label: () => t`Account`, icon: UserCircle, shortcut: '⇧A', roles: null as string[] | null },
```

- [ ] **Step 3: Verify frontend compiles**

Run: `npx tsc --noEmit -p apps/frontend/tsconfig.json 2>&1 | grep "error TS" | head -5 || echo "No errors"`
Expected: No errors

---

## Feature 2: Dashboard Homepage

### Task 3: Backend — Workspace-Wide Activity Endpoint

**Files:**
- Modify: `apps/backend/src/activity/activity.service.ts`
- Modify: `apps/backend/src/activity/activity.controller.ts`

- [ ] **Step 1: Add workspace activity method to ActivityService**

Add this method to `apps/backend/src/activity/activity.service.ts`:

```typescript
  async getWorkspaceActivity(
    token: string,
    workspaceId: string,
    options: {
      limit?: number;
      offset?: number;
      projectId?: string;
      userId?: string;
      action?: string;
      since?: string;
    } = {}
  ) {
    const client = this.supabaseService.getClientWithToken(token);
    const { limit = 20, offset = 0, projectId, userId, action, since } = options;

    // First get all project IDs in the workspace
    const { data: projects } = await client
      .from('projects')
      .select('id')
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null);

    if (!projects || projects.length === 0) return [];

    const projectIds = projects.map((p: any) => p.id);

    let query = client
      .from('project_activity')
      .select('*')
      .in('project_id', projectIds)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (projectId) query = query.eq('project_id', projectId);
    if (userId) query = query.eq('user_id', userId);
    if (action) query = query.eq('action', action);
    if (since) query = query.gte('created_at', since);

    const { data, error } = await query;

    if (error) throw new Error(`Failed to fetch workspace activity: ${error.message}`);
    return data;
  }
```

- [ ] **Step 2: Add workspace activity endpoint to ActivityController**

Replace the entire `apps/backend/src/activity/activity.controller.ts` with:

```typescript
import { AuthToken } from '@backend/auth/decorators/auth-token.decorator';
import { ActivityService } from '@backend/activity/activity.service';
import { Controller, Get, Param, Query } from '@nestjs/common';

@Controller()
export class ActivityController {
  constructor(private readonly activityService: ActivityService) {}

  @Get('projects/:projectId/activity')
  async getProjectActivity(
    @AuthToken() token: string,
    @Param('projectId') projectId: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number
  ) {
    const activity = await this.activityService.getProjectActivity(
      token,
      projectId,
      limit || 20,
      offset || 0
    );
    return { message: 'Activity retrieved', data: activity };
  }

  @Get('activity')
  async getWorkspaceActivity(
    @AuthToken() token: string,
    @Query('workspaceId') workspaceId: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
    @Query('projectId') projectId?: string,
    @Query('userId') userId?: string,
    @Query('action') action?: string,
    @Query('since') since?: string
  ) {
    const activity = await this.activityService.getWorkspaceActivity(token, workspaceId, {
      limit: limit || 20,
      offset: offset || 0,
      projectId,
      userId,
      action,
      since,
    });
    return { message: 'Workspace activity retrieved', data: activity };
  }
}
```

Note: Changed `@Controller('projects/:projectId/activity')` to `@Controller()` with explicit paths on each method, so both `/projects/:id/activity` and `/activity` work.

- [ ] **Step 3: Verify backend compiles**

Run: `npx tsc --noEmit -p apps/backend/tsconfig.json 2>&1 | grep "error TS" | head -5 || echo "No errors"`
Expected: No errors

---

### Task 4: Frontend — Activity Service and Hook

**Files:**
- Create: `apps/frontend/src/services/workspace/activity.ts`
- Create: `apps/frontend/src/hooks/useActivity.ts`

- [ ] **Step 1: Create workspace activity API service**

```typescript
// apps/frontend/src/services/workspace/activity.ts
import type { ApiClient, ApiResponse } from '@frontend/lib/api-client';

export async function getWorkspaceActivity(
  apiClient: ApiClient,
  workspaceId: string,
  params?: {
    limit?: number;
    offset?: number;
    projectId?: string;
    userId?: string;
    action?: string;
    since?: string;
  }
): Promise<ApiResponse<any>> {
  const query = new URLSearchParams();
  query.set('workspaceId', workspaceId);
  if (params?.limit) query.set('limit', String(params.limit));
  if (params?.offset) query.set('offset', String(params.offset));
  if (params?.projectId) query.set('projectId', params.projectId);
  if (params?.userId) query.set('userId', params.userId);
  if (params?.action) query.set('action', params.action);
  if (params?.since) query.set('since', params.since);
  return apiClient.get(`/activity?${query.toString()}`);
}
```

- [ ] **Step 2: Create activity hook**

```typescript
// apps/frontend/src/hooks/useActivity.ts
import { useQuery } from '@tanstack/react-query';

import { useApiClient } from '@frontend/lib/api-client';
import * as activityApi from '@frontend/services/workspace/activity';

export interface ActivityEntry {
  id: string;
  project_id: string;
  user_id: string;
  action: string;
  target_type?: string;
  target_id?: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

export const activityQueryKeys = {
  workspace: (workspaceId: string, filters?: Record<string, string>) =>
    ['activity', 'workspace', workspaceId, filters] as const,
};

export function useWorkspaceActivity(
  workspaceId: string | undefined,
  params?: {
    limit?: number;
    offset?: number;
    projectId?: string;
    userId?: string;
    action?: string;
    since?: string;
  }
) {
  const apiClient = useApiClient();

  return useQuery({
    queryKey: activityQueryKeys.workspace(workspaceId || '', params as any),
    queryFn: async () => {
      const result = await activityApi.getWorkspaceActivity(apiClient, workspaceId!, params);
      if (result.error) throw result.error;
      return (result.data as any)?.data as ActivityEntry[];
    },
    enabled: !!workspaceId,
    staleTime: 15_000,
  });
}
```

---

### Task 5: Frontend — Dashboard Homepage

**Files:**
- Create: `apps/frontend/src/pages/dashboard/home/page.tsx`
- Modify: `apps/frontend/src/router/index.tsx`

- [ ] **Step 1: Create the Dashboard Home page**

```typescript
// apps/frontend/src/pages/dashboard/home/page.tsx
import { t } from '@lingui/macro';
import {
  BriefcaseIcon,
  FolderSimple,
  Lightning,
  PlusIcon,
  UsersThree,
} from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { useNavigate } from 'react-router';

import { Badge } from '@frontend/components/Badge';
import { Button } from '@frontend/components/Button';
import { useWorkspaceActivity } from '@frontend/hooks/useActivity';
import { useProjects } from '@frontend/hooks/useProjects';
import { useWorkspaceMembers } from '@frontend/hooks/useWorkspace';
import { useAuthStore } from '@frontend/stores/auth';
import type { Project } from '@frontend/types/project';

dayjs.extend(relativeTime);

const statusVariant = (status: string) => {
  switch (status) {
    case 'ACTIVE': return 'success';
    case 'COMPLETED': return 'primary';
    case 'ON_HOLD': return 'warning';
    case 'ARCHIVED': return 'secondary';
    default: return 'primary';
  }
};

function StatCard({
  icon: Icon,
  label,
  value,
  detail,
  delay,
}: {
  icon: React.ElementType;
  label: string;
  value: number | string;
  detail?: string;
  delay: number;
}) {
  return (
    <motion.div
      className="border-border rounded-lg border p-5"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.3 }}
    >
      <div className="flex items-center gap-3">
        <div className="bg-primary/10 text-primary flex h-10 w-10 items-center justify-center rounded-lg">
          <Icon size={20} weight="duotone" />
        </div>
        <div>
          <p className="text-2xl font-bold tabular-nums">{value}</p>
          <p className="text-muted-foreground text-sm">{label}</p>
        </div>
      </div>
      {detail && (
        <p className="text-muted-foreground mt-2 text-xs">{detail}</p>
      )}
    </motion.div>
  );
}

export const DashboardHomePage = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const workspaceId = user?.workspaceId;
  const isAdmin = user?.workspaceRole === 'OWNER' || user?.workspaceRole === 'ADMIN';

  const { data: projects } = useProjects(workspaceId);
  const { data: members } = useWorkspaceMembers(isAdmin ? workspaceId : undefined);
  const { data: activity } = useWorkspaceActivity(workspaceId, { limit: 10 });

  const statusCounts = (projects || []).reduce(
    (acc: Record<string, number>, p: Project) => {
      acc[p.status] = (acc[p.status] || 0) + 1;
      return acc;
    },
    {}
  );

  const totalServices = (projects || []).reduce(
    (sum: number, p: Project) => sum + (p.servicesCount ?? 0),
    0
  );

  const statusDetail = ['ACTIVE', 'COMPLETED', 'ON_HOLD', 'ARCHIVED']
    .map((s) => `${statusCounts[s] || 0} ${s.toLowerCase().replace('_', ' ')}`)
    .join(', ');

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t`Dashboard`}</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {t`Welcome back, ${user?.displayName || user?.username}`}
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          icon={BriefcaseIcon}
          label={t`Projects`}
          value={projects?.length ?? 0}
          detail={statusDetail}
          delay={0}
        />
        <StatCard
          icon={FolderSimple}
          label={t`Services`}
          value={totalServices}
          delay={0.05}
        />
        <StatCard
          icon={UsersThree}
          label={t`Team Members`}
          value={isAdmin ? (members?.length ?? '—') : '—'}
          delay={0.1}
        />
      </div>

      {/* Quick Actions + Activity */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Activity Feed */}
        <div className="lg:col-span-2">
          <h2 className="text-lg font-semibold">{t`Recent Activity`}</h2>
          <div className="mt-3 space-y-1">
            {activity && activity.length > 0 ? (
              activity.map((entry, index) => (
                <motion.div
                  key={entry.id}
                  className="border-border flex items-start gap-3 rounded-md border-b py-3 last:border-0"
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.03 }}
                >
                  <div className="bg-muted mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full">
                    <Lightning size={14} weight="fill" className="text-muted-foreground" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">
                      <span className="font-medium">{entry.user_id.slice(0, 8)}</span>
                      {' '}{entry.action}
                      {entry.target_type && (
                        <span className="text-muted-foreground"> {entry.target_type}</span>
                      )}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {dayjs(entry.created_at).fromNow()}
                    </p>
                  </div>
                </motion.div>
              ))
            ) : (
              <p className="text-muted-foreground py-8 text-center text-sm">
                {t`No recent activity`}
              </p>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="text-lg font-semibold">{t`Quick Actions`}</h2>
          <div className="mt-3 space-y-2">
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={() => navigate('/dashboard/projects')}
            >
              <PlusIcon size={16} className="mr-2" />
              {t`Create Project`}
            </Button>
            {isAdmin && (
              <>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => navigate('/dashboard/team')}
                >
                  <UsersThree size={16} className="mr-2" />
                  {t`Add Member`}
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => navigate('/dashboard/settings')}
                >
                  <BriefcaseIcon size={16} className="mr-2" />
                  {t`Workspace Settings`}
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
```

- [ ] **Step 2: Update router — replace redirect with DashboardHomePage**

In `apps/frontend/src/router/index.tsx`, add import:
```typescript
import { DashboardHomePage } from '@frontend/pages/dashboard/home/page';
```

Replace this line:
```typescript
<Route index element={<Navigate replace to="/dashboard/projects" />} />
```
With:
```typescript
<Route index element={<DashboardHomePage />} />
```

- [ ] **Step 3: Verify compiles**

Run: `npx tsc --noEmit -p apps/frontend/tsconfig.json 2>&1 | grep "error TS" | head -5 || echo "No errors"`
Expected: No errors (aside from pre-existing EnvironmentTab errors)

---

## Feature 3: Activity Log UI

### Task 6: Activity Log Page

**Files:**
- Create: `apps/frontend/src/pages/dashboard/activity/page.tsx`

- [ ] **Step 1: Create the Activity Log page**

```typescript
// apps/frontend/src/pages/dashboard/activity/page.tsx
import { useState } from 'react';

import { t } from '@lingui/macro';
import {
  Lightning,
  PencilSimple,
  Plus,
  Trash,
} from '@phosphor-icons/react';
import { motion } from 'framer-motion';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

import { Button } from '@frontend/components/Button';
import { useWorkspaceActivity, type ActivityEntry } from '@frontend/hooks/useActivity';
import { useProjects } from '@frontend/hooks/useProjects';
import { useWorkspaceMembers } from '@frontend/hooks/useWorkspace';
import { cn } from '@frontend/lib/utils';
import { useAuthStore } from '@frontend/stores/auth';

dayjs.extend(relativeTime);

const timePresets = [
  { label: 'Today', since: () => dayjs().startOf('day').toISOString() },
  { label: 'Last 7 days', since: () => dayjs().subtract(7, 'day').toISOString() },
  { label: 'Last 30 days', since: () => dayjs().subtract(30, 'day').toISOString() },
  { label: 'All time', since: () => undefined },
] as const;

const actionIcon = (action: string) => {
  if (action.includes('created') || action.includes('added')) return Plus;
  if (action.includes('deleted') || action.includes('removed')) return Trash;
  return PencilSimple;
};

const selectClass =
  'border-border bg-background ring-offset-background text-sm rounded-md border px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary h-9';

export const ActivityPage = () => {
  const { user } = useAuthStore();
  const workspaceId = user?.workspaceId;
  const [activePreset, setActivePreset] = useState(3); // All time
  const [projectFilter, setProjectFilter] = useState('');
  const [userFilter, setUserFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [limit, setLimit] = useState(20);

  const since = timePresets[activePreset].since();

  const { data: activity, isLoading } = useWorkspaceActivity(workspaceId, {
    limit,
    projectId: projectFilter || undefined,
    userId: userFilter || undefined,
    action: actionFilter || undefined,
    since: since || undefined,
  });
  const { data: projects } = useProjects(workspaceId);
  const { data: members } = useWorkspaceMembers(workspaceId);

  const getMemberName = (userId: string) => {
    const member = members?.find((m) => m.userId === userId);
    return member?.displayName || member?.username || userId.slice(0, 8);
  };

  const getProjectName = (projectId: string) => {
    const project = projects?.find((p) => p.id === projectId);
    return project?.name || projectId.slice(0, 8);
  };

  return (
    <div>
      <h1 className="text-2xl font-bold">{t`Activity Log`}</h1>

      {/* Filters */}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {/* Time presets */}
        <div className="flex gap-1">
          {timePresets.map((preset, i) => (
            <Button
              key={preset.label}
              variant={activePreset === i ? 'default' : 'outline'}
              size="sm"
              onClick={() => { setActivePreset(i); setLimit(20); }}
            >
              {preset.label}
            </Button>
          ))}
        </div>

        {/* Dropdowns */}
        <select
          value={projectFilter}
          onChange={(e) => setProjectFilter(e.target.value)}
          className={selectClass}
        >
          <option value="">{t`All Projects`}</option>
          {projects?.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>

        <select
          value={userFilter}
          onChange={(e) => setUserFilter(e.target.value)}
          className={selectClass}
        >
          <option value="">{t`All Users`}</option>
          {members?.map((m) => (
            <option key={m.userId} value={m.userId}>
              {m.displayName || m.username}
            </option>
          ))}
        </select>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className={selectClass}
        >
          <option value="">{t`All Actions`}</option>
          <option value="created">{t`Created`}</option>
          <option value="updated">{t`Updated`}</option>
          <option value="deleted">{t`Deleted`}</option>
        </select>
      </div>

      {/* Activity List */}
      <div className="mt-6">
        {isLoading && (
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-muted h-14 animate-pulse rounded-md" />
            ))}
          </div>
        )}

        {!isLoading && activity && activity.length > 0 && (
          <div className="space-y-1">
            {activity.map((entry: ActivityEntry, index: number) => {
              const Icon = actionIcon(entry.action);
              return (
                <motion.div
                  key={entry.id}
                  className="border-border flex items-start gap-3 border-b py-3 last:border-0"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.02 }}
                >
                  <div className="bg-muted mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full">
                    <Icon size={14} weight="bold" className="text-muted-foreground" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">
                      <span className="font-semibold">{getMemberName(entry.user_id)}</span>
                      {' '}{entry.action}
                      {entry.target_type && (
                        <span className="text-muted-foreground"> {entry.target_type}</span>
                      )}
                      <span className="text-muted-foreground"> in </span>
                      <span className="font-medium">{getProjectName(entry.project_id)}</span>
                    </p>
                    <p className="text-muted-foreground text-xs mt-0.5">
                      {dayjs(entry.created_at).fromNow()}
                    </p>
                  </div>
                </motion.div>
              );
            })}

            {activity.length >= limit && (
              <div className="pt-3 text-center">
                <Button variant="outline" size="sm" onClick={() => setLimit((l) => l + 20)}>
                  {t`Load more`}
                </Button>
              </div>
            )}
          </div>
        )}

        {!isLoading && (!activity || activity.length === 0) && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Lightning size={40} weight="duotone" className="text-muted-foreground mb-3" />
            <p className="text-muted-foreground text-sm">{t`No activity found`}</p>
          </div>
        )}
      </div>
    </div>
  );
};
```

---

### Task 7: Add Activity Route and Sidebar Link

**Files:**
- Modify: `apps/frontend/src/router/index.tsx`
- Modify: `apps/frontend/src/pages/dashboard/_components/Sidebar.tsx`

- [ ] **Step 1: Add route**

Add import in router:
```typescript
import { ActivityPage } from '@frontend/pages/dashboard/activity/page';
```

Add route inside `<Route element={<DashboardLayout />}>`:
```typescript
<Route path="activity" element={<ActivityPage />} />
```

- [ ] **Step 2: Add Activity link to Sidebar**

Add `ClockCounterClockwise` to the phosphor-icons import in Sidebar.tsx:
```typescript
import { BriefcaseIcon, ClockCounterClockwise, GearIcon, UserCircle, UsersThree } from '@phosphor-icons/react';
```

Add to navItems array (after Team, before Settings):
```typescript
{ path: '/dashboard/activity', label: () => t`Activity`, icon: ClockCounterClockwise, shortcut: '⇧L', roles: ['OWNER', 'ADMIN'] },
```

- [ ] **Step 3: Verify compiles**

Run: `npx tsc --noEmit -p apps/frontend/tsconfig.json 2>&1 | grep "error TS" | head -5 || echo "No errors"`
Expected: No errors

---

## Feature 4: Beautify Kanban Board

### Task 8: Kanban Board Visual Overhaul

**Files:**
- Modify: `apps/frontend/src/pages/dashboard/projects/_components/KanbanBoard.tsx`

- [ ] **Step 1: Replace KanbanBoard.tsx with the beautified version**

```typescript
import { useState } from 'react';

import { t } from '@lingui/macro';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useDroppable } from '@dnd-kit/core';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import {
  CalendarBlank,
  DotsThree,
  FolderSimple,
} from '@phosphor-icons/react';
import { motion, AnimatePresence } from 'framer-motion';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router';

import { cn } from '@frontend/lib/utils';
import type { Project } from '@frontend/types/project';

const columns = [
  { id: 'ACTIVE', label: 'Active', accentColor: 'emerald', dotClass: 'bg-emerald-400 shadow-emerald-400/50', borderGlow: 'border-emerald-500/40 shadow-[0_0_15px_rgba(52,211,153,0.1)]', barClass: 'bg-emerald-400' },
  { id: 'COMPLETED', label: 'Completed', accentColor: 'blue', dotClass: 'bg-blue-400 shadow-blue-400/50', borderGlow: 'border-blue-500/40 shadow-[0_0_15px_rgba(96,165,250,0.1)]', barClass: 'bg-blue-400' },
  { id: 'ON_HOLD', label: 'On Hold', accentColor: 'amber', dotClass: 'bg-amber-400 shadow-amber-400/50', borderGlow: 'border-amber-500/40 shadow-[0_0_15px_rgba(251,191,36,0.1)]', barClass: 'bg-amber-400' },
  { id: 'ARCHIVED', label: 'Archived', accentColor: 'slate', dotClass: 'bg-slate-400 shadow-slate-400/50', borderGlow: 'border-slate-500/30 shadow-[0_0_15px_rgba(148,163,184,0.05)]', barClass: 'bg-slate-400' },
] as const;

type KanbanBoardProps = {
  projects: Project[];
  onStatusChange: (projectId: string, newStatus: string) => void;
};

function getTimelineProgress(startDate?: string | null, endDate?: string | null): number | null {
  if (!startDate || !endDate) return null;
  const start = dayjs(startDate);
  const end = dayjs(endDate);
  const now = dayjs();
  const total = end.diff(start, 'day');
  if (total <= 0) return 100;
  const elapsed = now.diff(start, 'day');
  return Math.max(0, Math.min(100, Math.round((elapsed / total) * 100)));
}

// --- Draggable Card ---

function ProjectCard({ project, column }: { project: Project; column: typeof columns[number] }) {
  const navigate = useNavigate();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    isDragging,
  } = useDraggable({ id: project.id, data: { project } });

  const progress = getTimelineProgress(project.start_date, project.end_date);

  const style = transform
    ? {
        transform: CSS.Translate.toString(transform),
        opacity: isDragging ? 0.3 : 1,
        scale: isDragging ? 0.95 : 1,
      }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={cn(
        'group relative cursor-grab overflow-hidden rounded-xl border transition-all duration-200',
        'border-white/[0.06] bg-white/[0.03] backdrop-blur-sm',
        'hover:border-white/[0.12] hover:bg-white/[0.05] hover:shadow-lg hover:shadow-black/20',
        'active:cursor-grabbing active:scale-[1.03]',
        isDragging && 'ring-1 ring-primary/30'
      )}
      onClick={() => navigate(`/dashboard/projects/${project.id}`)}
    >
      {/* Left accent stripe */}
      <div className={cn('absolute left-0 top-0 h-full w-[3px]', column.barClass, 'opacity-60')} />

      <div className="p-3.5 pl-4">
        {/* Project name */}
        <p className="font-display text-sm font-semibold leading-snug pr-6">{project.name}</p>

        {/* Description */}
        {project.description && (
          <p className="text-muted-foreground/70 mt-1.5 text-xs leading-relaxed line-clamp-2">
            {project.description}
          </p>
        )}

        {/* Meta row */}
        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center gap-3 text-muted-foreground/60">
            <span className="flex items-center gap-1 text-xs">
              <FolderSimple size={13} weight="duotone" />
              {project.servicesCount ?? 0}
            </span>
            {project.start_date && (
              <span className="flex items-center gap-1 text-xs">
                <CalendarBlank size={13} weight="duotone" />
                {dayjs(project.start_date).format('MMM D')}
              </span>
            )}
          </div>
          <DotsThree
            size={16}
            weight="bold"
            className="text-muted-foreground opacity-0 transition-opacity group-hover:opacity-40"
          />
        </div>
      </div>

      {/* Timeline progress bar */}
      {progress !== null && (
        <div className="h-[2px] w-full bg-white/[0.04]">
          <motion.div
            className={cn('h-full', column.barClass, 'opacity-50')}
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          />
        </div>
      )}
    </div>
  );
}

// --- Overlay Card ---

function DragOverlayCard({ project, column }: { project: Project; column: typeof columns[number] }) {
  return (
    <div className={cn(
      'w-[280px] overflow-hidden rounded-xl border backdrop-blur-md',
      'border-primary/30 bg-white/[0.06] shadow-2xl shadow-primary/10 ring-1 ring-primary/20',
      'rotate-[2deg]'
    )}>
      <div className={cn('absolute left-0 top-0 h-full w-[3px]', column.barClass)} />
      <div className="p-3.5 pl-4">
        <p className="font-display text-sm font-semibold leading-snug">{project.name}</p>
        {project.description && (
          <p className="text-muted-foreground/70 mt-1.5 text-xs leading-relaxed line-clamp-2">
            {project.description}
          </p>
        )}
        <div className="mt-3 flex items-center gap-3 text-muted-foreground/60">
          <span className="flex items-center gap-1 text-xs">
            <FolderSimple size={13} weight="duotone" />
            {project.servicesCount ?? 0}
          </span>
        </div>
      </div>
    </div>
  );
}

// --- Droppable Column ---

function KanbanColumn({
  column,
  projects,
  isOver,
}: {
  column: typeof columns[number];
  projects: Project[];
  isOver: boolean;
}) {
  const { setNodeRef } = useDroppable({ id: column.id });

  return (
    <div className="flex min-w-[280px] flex-1 flex-col">
      {/* Column header */}
      <div className="mb-3 flex items-center gap-2.5 px-1">
        <div className={cn(
          'h-2 w-2 rounded-full shadow-[0_0_6px]',
          column.dotClass,
          column.id === 'ACTIVE' && 'animate-pulse'
        )} />
        <span className="text-sm font-semibold text-foreground/80">{column.label}</span>
        <span className="ml-auto rounded-full bg-white/[0.06] px-2 py-0.5 text-xs font-medium text-muted-foreground/60 tabular-nums">
          {projects.length}
        </span>
      </div>

      {/* Drop zone */}
      <div
        ref={setNodeRef}
        className={cn(
          'flex flex-1 flex-col gap-2.5 rounded-xl border p-2.5 transition-all duration-300 min-h-[200px]',
          isOver
            ? cn(column.borderGlow, 'bg-white/[0.02]')
            : 'border-transparent bg-white/[0.01]'
        )}
      >
        <AnimatePresence mode="popLayout">
          {projects.map((project, index) => (
            <motion.div
              key={project.id}
              layout
              initial={{ opacity: 0, y: 12, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{
                delay: index * 0.04,
                duration: 0.25,
                layout: { type: 'spring', stiffness: 350, damping: 30 },
              }}
            >
              <ProjectCard project={project} column={column} />
            </motion.div>
          ))}
        </AnimatePresence>

        {projects.length === 0 && (
          <div className="flex flex-1 items-center justify-center py-8">
            <p className={cn(
              'text-xs transition-colors duration-300',
              isOver ? 'text-muted-foreground/40' : 'text-muted-foreground/20'
            )}>
              {t`Drop projects here`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// --- Main Board ---

export function KanbanBoard({ projects, onStatusChange }: KanbanBoardProps) {
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [overColumn, setOverColumn] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const projectsByStatus = columns.reduce(
    (acc, col) => {
      acc[col.id] = projects.filter((p) => p.status === col.id);
      return acc;
    },
    {} as Record<string, Project[]>
  );

  const activeColumn = activeProject
    ? columns.find((c) => c.id === activeProject.status) || columns[0]
    : columns[0];

  const handleDragStart = (event: DragStartEvent) => {
    setActiveProject(event.active.data.current?.project as Project);
  };

  const handleDragOver = (event: any) => {
    setOverColumn(event.over?.id ?? null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveProject(null);
    setOverColumn(null);

    if (!over) return;

    const project = active.data.current?.project as Project;
    const newStatus = over.id as string;

    if (project && newStatus !== project.status) {
      onStatusChange(project.id, newStatus);
    }
  };

  const handleDragCancel = () => {
    setActiveProject(null);
    setOverColumn(null);
  };

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-subtle">
        {columns.map((column) => (
          <KanbanColumn
            key={column.id}
            column={column}
            projects={projectsByStatus[column.id] || []}
            isOver={overColumn === column.id}
          />
        ))}
      </div>

      <DragOverlay dropAnimation={{
        duration: 250,
        easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      }}>
        {activeProject ? (
          <DragOverlayCard project={activeProject} column={activeColumn} />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
```

- [ ] **Step 2: Verify compiles**

Run: `npx tsc --noEmit -p apps/frontend/tsconfig.json 2>&1 | grep "KanbanBoard\|error TS" | head -5 || echo "No errors"`
Expected: No errors

---

### Task 9: End-to-End Verification

- [ ] **Step 1: Restart dev servers**

Run: `lsof -ti :4000 | xargs kill -9 2>/dev/null; lsof -ti :3001 | xargs kill -9 2>/dev/null; sleep 2; rm -rf .nx; pnpm run dev:all`

- [ ] **Step 2: Verify Account page**

1. Login as `ethan` / `Pass1234`
2. Click "Account" in sidebar
3. Change password: current=`Pass1234`, new=`NewPass5678`, confirm=`NewPass5678`
4. Verify success message
5. Logout and login with new password

- [ ] **Step 3: Verify Dashboard Homepage**

1. Login as `admin` / `admin123`
2. Go to `/dashboard` — should show stats cards, activity feed, quick actions
3. Verify "Add Member" and "Workspace Settings" quick actions visible
4. Login as `ethan` — verify "Add Member" hidden

- [ ] **Step 4: Verify Activity Log**

1. Login as `admin`
2. Click "Activity" in sidebar
3. Verify filter bar with time presets, project/user/action dropdowns
4. Test filtering by project, time preset

- [ ] **Step 5: Verify Kanban Board**

1. Go to Projects → Board view
2. Verify glass-morphism cards with left accent stripes
3. Verify glowing column dots (Active should pulse)
4. Drag a card between columns — verify rotation on drag, glow on drop zone
5. Verify timeline progress bar on cards with start/end dates

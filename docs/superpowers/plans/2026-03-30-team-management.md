# Team Management Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Allow admins to create dev accounts, add them to the workspace, and let devs self-serve credentials via the shared vault.

**Architecture:** Extend the existing workspaces module with member CRUD endpoints. Add a Team page and Workspace Settings page to the frontend dashboard. Update RLS policies so MEMBERs can read/write projects, services, and vault. Add `workspaceRole` to the auth response so the frontend can conditionally show admin-only UI.

**Tech Stack:** NestJS, Supabase PostgreSQL (RLS), React 19, TanStack Query, Zustand, TailwindCSS, Radix UI

---

## File Structure

### Backend (new/modified)
- Create: `apps/backend/src/workspaces/dto/workspace-member.dto.ts` — DTOs for member CRUD
- Modify: `apps/backend/src/workspaces/workspaces.controller.ts` — Add member endpoints
- Modify: `apps/backend/src/workspaces/workspaces.service.ts` — Add member service methods
- Modify: `apps/backend/src/auth/auth.service.ts` — Include workspaceRole in login/profile response

### Database
- Create: `supabase/migrations/007_member_access_policies.sql` — Update RLS for MEMBER write access

### Frontend (new)
- Create: `apps/frontend/src/services/workspace/index.ts` — Workspace API functions
- Create: `apps/frontend/src/hooks/useWorkspace.ts` — Workspace hooks (members CRUD)
- Create: `apps/frontend/src/pages/dashboard/team/page.tsx` — Team management page
- Create: `apps/frontend/src/pages/dashboard/team/_dialog/AddMemberDialog.tsx` — Add member dialog
- Create: `apps/frontend/src/pages/dashboard/team/_dialog/BulkAddDialog.tsx` — Bulk add dialog
- Create: `apps/frontend/src/pages/dashboard/team/_dialog/EditMemberDialog.tsx` — Edit member dialog
- Create: `apps/frontend/src/pages/dashboard/settings/page.tsx` — Workspace settings page

### Frontend (modified)
- Modify: `apps/frontend/src/types/auth.ts` — Add workspaceRole to User type
- Modify: `apps/frontend/src/pages/dashboard/_components/Sidebar.tsx` — Add Team and Settings links with role-based visibility
- Modify: `apps/frontend/src/router/index.tsx` — Add routes for /dashboard/team and /dashboard/settings

---

### Task 1: Database — Update RLS Policies for MEMBER Access

**Files:**
- Create: `supabase/migrations/007_member_access_policies.sql`

- [ ] **Step 1: Write the migration SQL**

```sql
-- Migration: Allow MEMBER role to write projects, services, and read vault
-- Currently MEMBERs can only SELECT projects/services. This adds INSERT/UPDATE/DELETE.

-- Projects: Allow members to create/update (not just admins)
DROP POLICY IF EXISTS "Projects insert policy" ON "projects";
CREATE POLICY "Projects insert policy" ON "projects"
  FOR INSERT TO authenticated
  WITH CHECK (
    private.is_workspace_member(auth.jwt()->>'sub', workspace_id)
  );

DROP POLICY IF EXISTS "Projects update policy" ON "projects";
CREATE POLICY "Projects update policy" ON "projects"
  FOR UPDATE TO authenticated
  USING (
    private.is_workspace_member(auth.jwt()->>'sub', workspace_id)
    AND deleted_at IS NULL
  );

DROP POLICY IF EXISTS "Projects delete policy" ON "projects";
CREATE POLICY "Projects delete policy" ON "projects"
  FOR DELETE TO authenticated
  USING (
    private.is_workspace_member(auth.jwt()->>'sub', workspace_id)
  );

-- Project services: Allow members to create/update/delete
DROP POLICY IF EXISTS "Services insert policy" ON "project_services";
CREATE POLICY "Services insert policy" ON "project_services"
  FOR INSERT TO authenticated
  WITH CHECK (
    private.can_access_project(auth.jwt()->>'sub', project_id)
  );

DROP POLICY IF EXISTS "Services update policy" ON "project_services";
CREATE POLICY "Services update policy" ON "project_services"
  FOR UPDATE TO authenticated
  USING (
    private.can_access_project(auth.jwt()->>'sub', project_id)
  );

DROP POLICY IF EXISTS "Services delete policy" ON "project_services";
CREATE POLICY "Services delete policy" ON "project_services"
  FOR DELETE TO authenticated
  USING (
    private.can_access_project(auth.jwt()->>'sub', project_id)
  );

-- Workspace vault: Allow all workspace members to SELECT (read vault to unlock)
DROP POLICY IF EXISTS "Vault select policy" ON "workspace_vault";
CREATE POLICY "Vault select policy" ON "workspace_vault"
  FOR SELECT TO authenticated
  USING (
    private.is_workspace_member(auth.jwt()->>'sub', workspace_id)
  );

-- Vault INSERT/UPDATE remain owner-only (no change needed)
```

- [ ] **Step 2: Run the migration**

Run: `psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -f supabase/migrations/007_member_access_policies.sql`
Expected: Multiple `DROP POLICY` / `CREATE POLICY` successes

- [ ] **Step 3: Verify by checking policies**

Run: `psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -c "SELECT tablename, policyname FROM pg_policies WHERE schemaname = 'public' ORDER BY tablename;"`
Expected: Updated policies for projects, project_services, workspace_vault visible

---

### Task 2: Backend — Add Member DTOs

**Files:**
- Create: `apps/backend/src/workspaces/dto/workspace-member.dto.ts`

- [ ] **Step 1: Create the DTO file**

```typescript
import { IsArray, IsEnum, IsNotEmpty, IsOptional, IsString, MinLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateMemberDto {
  @IsString()
  @IsNotEmpty()
  username: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  password: string;

  @IsString()
  @IsOptional()
  displayName?: string;

  @IsString()
  @IsOptional()
  @IsEnum(['ADMIN', 'MEMBER'])
  role?: string;
}

export class BulkCreateMembersDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateMemberDto)
  members: CreateMemberDto[];
}

export class UpdateMemberDto {
  @IsString()
  @IsOptional()
  displayName?: string;

  @IsString()
  @IsOptional()
  @IsEnum(['ADMIN', 'MEMBER'])
  role?: string;

  @IsString()
  @IsOptional()
  @MinLength(8)
  password?: string;
}

export class ActivateMemberDto {
  @IsNotEmpty()
  isActive: boolean;
}
```

- [ ] **Step 2: Verify the file compiles**

Run: `npx tsc --noEmit -p apps/backend/tsconfig.json 2>&1 | grep workspace-member || echo "No errors"`
Expected: No errors

---

### Task 3: Backend — Add Member Service Methods

**Files:**
- Modify: `apps/backend/src/workspaces/workspaces.service.ts`

- [ ] **Step 1: Add bcrypt import and member methods to WorkspacesService**

Add to the top of the file:
```typescript
import * as bcrypt from 'bcryptjs';
import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';

const BCRYPT_SALT_ROUNDS = 12;
```

Add the following methods to the `WorkspacesService` class:

```typescript
  async getWorkspaceMembers(token: string, workspaceId: string) {
    const client = this.supabaseService.getClientWithToken(token);

    const { data, error } = await client
      .from('workspace_members')
      .select('user_id, role')
      .eq('workspace_id', workspaceId);

    if (error) throw new Error(`Failed to fetch members: ${error.message}`);

    if (!data || data.length === 0) return [];

    // Fetch user details for each member
    const serviceClient = this.supabaseService.getServiceRoleClient();
    const userIds = data.map((m: any) => m.user_id);
    const { data: users, error: usersError } = await serviceClient
      .from('users')
      .select('id, username, display_name, is_active, created_at')
      .in('id', userIds);

    if (usersError) throw new Error(`Failed to fetch user details: ${usersError.message}`);

    return data.map((member: any) => {
      const user = users?.find((u: any) => u.id === member.user_id);
      return {
        userId: member.user_id,
        username: user?.username,
        displayName: user?.display_name,
        role: member.role,
        isActive: user?.is_active ?? true,
        createdAt: user?.created_at,
      };
    });
  }

  async createMember(
    workspaceId: string,
    data: { username: string; password: string; displayName?: string; role?: string }
  ) {
    const client = this.supabaseService.getServiceRoleClient();

    // Check if username already exists
    const { data: existing } = await client
      .from('users')
      .select('id')
      .eq('username', data.username.toLowerCase())
      .single();

    if (existing) throw new ConflictException('Username already taken');

    // Create user
    const passwordHash = await bcrypt.hash(data.password, BCRYPT_SALT_ROUNDS);
    const { data: user, error } = await client
      .from('users')
      .insert({
        username: data.username.toLowerCase(),
        password_hash: passwordHash,
        display_name: data.displayName || null,
      })
      .select('id, username, display_name, is_active, created_at')
      .single();

    if (error || !user) throw new Error(`Failed to create user: ${error?.message}`);

    // Add to workspace
    const role = data.role || 'MEMBER';
    const { error: memberError } = await client
      .from('workspace_members')
      .insert({ workspace_id: workspaceId, user_id: user.id, role });

    if (memberError) throw new Error(`Failed to add member: ${memberError.message}`);

    return {
      userId: user.id,
      username: user.username,
      displayName: user.display_name,
      role,
      isActive: user.is_active,
      createdAt: user.created_at,
    };
  }

  async bulkCreateMembers(
    workspaceId: string,
    members: { username: string; password: string; displayName?: string; role?: string }[]
  ) {
    const client = this.supabaseService.getServiceRoleClient();

    // Check for duplicate usernames
    const usernames = members.map((m) => m.username.toLowerCase());
    const { data: existing } = await client
      .from('users')
      .select('username')
      .in('username', usernames);

    if (existing && existing.length > 0) {
      const duplicates = existing.map((u: any) => u.username);
      throw new ConflictException(`Usernames already taken: ${duplicates.join(', ')}`);
    }

    // Create all users
    const results = [];
    for (const member of members) {
      const result = await this.createMember(workspaceId, member);
      results.push(result);
    }

    return results;
  }

  async updateMember(
    workspaceId: string,
    userId: string,
    data: { displayName?: string; role?: string; password?: string }
  ) {
    const client = this.supabaseService.getServiceRoleClient();

    // Check member exists in workspace
    const { data: membership } = await client
      .from('workspace_members')
      .select('role')
      .eq('workspace_id', workspaceId)
      .eq('user_id', userId)
      .single();

    if (!membership) throw new NotFoundException('Member not found in workspace');

    // Prevent changing OWNER role
    if (membership.role === 'OWNER') {
      throw new ForbiddenException('Cannot modify the workspace owner');
    }

    // Update user profile
    if (data.displayName !== undefined || data.password !== undefined) {
      const userUpdate: Record<string, unknown> = {};
      if (data.displayName !== undefined) userUpdate.display_name = data.displayName;
      if (data.password !== undefined) {
        userUpdate.password_hash = await bcrypt.hash(data.password, BCRYPT_SALT_ROUNDS);
      }

      await client.from('users').update(userUpdate).eq('id', userId);
    }

    // Update role
    if (data.role !== undefined && data.role !== membership.role) {
      await client
        .from('workspace_members')
        .update({ role: data.role })
        .eq('workspace_id', workspaceId)
        .eq('user_id', userId);
    }

    return { userId, updated: true };
  }

  async removeMember(workspaceId: string, userId: string) {
    const client = this.supabaseService.getServiceRoleClient();

    // Check member exists
    const { data: membership } = await client
      .from('workspace_members')
      .select('role')
      .eq('workspace_id', workspaceId)
      .eq('user_id', userId)
      .single();

    if (!membership) throw new NotFoundException('Member not found');
    if (membership.role === 'OWNER') throw new ForbiddenException('Cannot remove the workspace owner');

    await client
      .from('workspace_members')
      .delete()
      .eq('workspace_id', workspaceId)
      .eq('user_id', userId);

    return { userId, removed: true };
  }

  async activateMember(workspaceId: string, userId: string, isActive: boolean) {
    const client = this.supabaseService.getServiceRoleClient();

    // Verify membership
    const { data: membership } = await client
      .from('workspace_members')
      .select('role')
      .eq('workspace_id', workspaceId)
      .eq('user_id', userId)
      .single();

    if (!membership) throw new NotFoundException('Member not found');
    if (membership.role === 'OWNER') throw new ForbiddenException('Cannot deactivate the workspace owner');

    await client.from('users').update({ is_active: isActive }).eq('id', userId);

    return { userId, isActive };
  }

  async getUserWorkspaceRole(userId: string, workspaceId: string): Promise<string | null> {
    const client = this.supabaseService.getServiceRoleClient();

    const { data } = await client
      .from('workspace_members')
      .select('role')
      .eq('workspace_id', workspaceId)
      .eq('user_id', userId)
      .single();

    return data?.role || null;
  }

  async updateWorkspace(token: string, workspaceId: string, data: { name: string }) {
    const client = this.supabaseService.getClientWithToken(token);

    const { data: workspace, error } = await client
      .from('workspaces')
      .update({ name: data.name })
      .eq('id', workspaceId)
      .select()
      .single();

    if (error) throw new Error(`Failed to update workspace: ${error.message}`);
    return workspace;
  }
```

- [ ] **Step 2: Verify the file compiles**

Run: `npx tsc --noEmit -p apps/backend/tsconfig.json 2>&1 | grep workspaces.service || echo "No errors"`
Expected: No errors

---

### Task 4: Backend — Add Member Controller Endpoints

**Files:**
- Modify: `apps/backend/src/workspaces/workspaces.controller.ts`

- [ ] **Step 1: Replace the controller with member endpoints added**

```typescript
import { AuthToken } from '@backend/auth/decorators/auth-token.decorator';
import { CurrentUser } from '@backend/auth/decorators/current-user.decorator';
import {
  ActivateMemberDto,
  BulkCreateMembersDto,
  CreateMemberDto,
  UpdateMemberDto,
} from '@backend/workspaces/dto/workspace-member.dto';
import { WorkspacesService } from '@backend/workspaces/workspaces.service';
import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Post,
  Put,
} from '@nestjs/common';

@Controller('workspaces')
export class WorkspacesController {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @Get()
  async getUserWorkspaces(@AuthToken() token: string) {
    const workspaces = await this.workspacesService.getUserWorkspaces(token);
    return { message: 'Workspaces retrieved', data: workspaces };
  }

  @Post()
  async createWorkspace(@CurrentUser() userId: string, @Body() body: { name: string }) {
    const workspace = await this.workspacesService.createWorkspace(userId, body.name);
    return { message: 'Workspace created', data: workspace };
  }

  @Put(':id')
  async updateWorkspace(
    @AuthToken() token: string,
    @Param('id') id: string,
    @Body() body: { name: string }
  ) {
    const workspace = await this.workspacesService.updateWorkspace(token, id, body);
    return { message: 'Workspace updated', data: workspace };
  }

  // --- Member Management ---

  @Get(':id/members')
  async getMembers(
    @AuthToken() token: string,
    @CurrentUser() userId: string,
    @Param('id') workspaceId: string
  ) {
    await this.assertAdminAccess(userId, workspaceId);
    const members = await this.workspacesService.getWorkspaceMembers(token, workspaceId);
    return { message: 'Members retrieved', data: members };
  }

  @Post(':id/members')
  async createMember(
    @CurrentUser() userId: string,
    @Param('id') workspaceId: string,
    @Body() dto: CreateMemberDto
  ) {
    await this.assertAdminAccess(userId, workspaceId);
    const member = await this.workspacesService.createMember(workspaceId, {
      username: dto.username,
      password: dto.password,
      displayName: dto.displayName,
      role: dto.role,
    });
    return { message: 'Member created', data: member };
  }

  @Post(':id/members/bulk')
  async bulkCreateMembers(
    @CurrentUser() userId: string,
    @Param('id') workspaceId: string,
    @Body() dto: BulkCreateMembersDto
  ) {
    await this.assertAdminAccess(userId, workspaceId);
    const members = await this.workspacesService.bulkCreateMembers(
      workspaceId,
      dto.members.map((m) => ({
        username: m.username,
        password: m.password,
        displayName: m.displayName,
        role: m.role,
      }))
    );
    return { message: `${members.length} members created`, data: members };
  }

  @Put(':id/members/:userId')
  async updateMember(
    @CurrentUser() currentUserId: string,
    @Param('id') workspaceId: string,
    @Param('userId') userId: string,
    @Body() dto: UpdateMemberDto
  ) {
    await this.assertAdminAccess(currentUserId, workspaceId);
    const result = await this.workspacesService.updateMember(workspaceId, userId, {
      displayName: dto.displayName,
      role: dto.role,
      password: dto.password,
    });
    return { message: 'Member updated', data: result };
  }

  @Delete(':id/members/:userId')
  async removeMember(
    @CurrentUser() currentUserId: string,
    @Param('id') workspaceId: string,
    @Param('userId') userId: string
  ) {
    await this.assertAdminAccess(currentUserId, workspaceId);
    const result = await this.workspacesService.removeMember(workspaceId, userId);
    return { message: 'Member removed', data: result };
  }

  @Put(':id/members/:userId/activate')
  async activateMember(
    @CurrentUser() currentUserId: string,
    @Param('id') workspaceId: string,
    @Param('userId') userId: string,
    @Body() dto: ActivateMemberDto
  ) {
    await this.assertAdminAccess(currentUserId, workspaceId);
    const result = await this.workspacesService.activateMember(workspaceId, userId, dto.isActive);
    return { message: dto.isActive ? 'Member activated' : 'Member deactivated', data: result };
  }

  // --- Helpers ---

  private async assertAdminAccess(userId: string, workspaceId: string) {
    const role = await this.workspacesService.getUserWorkspaceRole(userId, workspaceId);
    if (role !== 'OWNER' && role !== 'ADMIN') {
      throw new ForbiddenException('Only workspace owners and admins can manage members');
    }
  }
}
```

- [ ] **Step 2: Verify backend compiles**

Run: `npx tsc --noEmit -p apps/backend/tsconfig.json 2>&1 | grep -E "error TS" | head -5 || echo "No errors"`
Expected: No errors

---

### Task 5: Backend — Add workspaceRole to Auth Response

**Files:**
- Modify: `apps/backend/src/auth/auth.service.ts`
- Modify: `apps/frontend/src/types/auth.ts`

- [ ] **Step 1: Update the login method in auth.service.ts**

Find the login method where it builds the profile object (after fetching membership). Change:

```typescript
    const profile: UserProfile = {
      id: user.id,
      username: user.username,
      displayName: user.display_name,
      workspaceId: membership?.workspace_id,
    };
```

To:

```typescript
    // Fetch role along with workspace_id
    const { data: membership } = await client
      .from('workspace_members')
      .select('workspace_id, role')
      .eq('user_id', user.id)
      .limit(1)
      .single();

    const profile: UserProfile = {
      id: user.id,
      username: user.username,
      displayName: user.display_name,
      workspaceId: membership?.workspace_id,
      workspaceRole: membership?.role || null,
    };
```

Note: The existing membership query fetches only `workspace_id`. Update it to also select `role`. Make sure to update both the `login()` and `getProfile()` methods identically.

- [ ] **Step 2: Update UserProfile interface in auth.service.ts**

Add `workspaceRole?: string;` to the `UserProfile` interface used in auth.service.ts.

- [ ] **Step 3: Update frontend User type**

In `apps/frontend/src/types/auth.ts`, change:

```typescript
export interface User {
  id: string;
  username: string;
  displayName?: string;
  workspaceId?: string;
}
```

To:

```typescript
export interface User {
  id: string;
  username: string;
  displayName?: string;
  workspaceId?: string;
  workspaceRole?: string;
}
```

- [ ] **Step 4: Verify both compile**

Run: `npx tsc --noEmit -p apps/backend/tsconfig.json 2>&1 | grep "error TS" | head -5 || echo "Backend OK"`
Run: `npx tsc --noEmit -p apps/frontend/tsconfig.json 2>&1 | grep "error TS" | head -5 || echo "Frontend OK"`
Expected: No new errors

---

### Task 6: Frontend — Create Workspace API Service

**Files:**
- Create: `apps/frontend/src/services/workspace/index.ts`

- [ ] **Step 1: Create the workspace API service**

```typescript
import type { ApiClient, ApiResponse } from '@frontend/lib/api-client';

export function getWorkspaceMembers(
  apiClient: ApiClient,
  workspaceId: string
): Promise<ApiResponse<any>> {
  return apiClient.get(`/workspaces/${workspaceId}/members`);
}

export function createMember(
  apiClient: ApiClient,
  workspaceId: string,
  data: { username: string; password: string; displayName?: string; role?: string }
): Promise<ApiResponse<any>> {
  return apiClient.post(`/workspaces/${workspaceId}/members`, data);
}

export function bulkCreateMembers(
  apiClient: ApiClient,
  workspaceId: string,
  members: { username: string; password: string; displayName?: string; role?: string }[]
): Promise<ApiResponse<any>> {
  return apiClient.post(`/workspaces/${workspaceId}/members/bulk`, { members });
}

export function updateMember(
  apiClient: ApiClient,
  workspaceId: string,
  userId: string,
  data: { displayName?: string; role?: string; password?: string }
): Promise<ApiResponse<any>> {
  return apiClient.put(`/workspaces/${workspaceId}/members/${userId}`, data);
}

export function removeMember(
  apiClient: ApiClient,
  workspaceId: string,
  userId: string
): Promise<ApiResponse<any>> {
  return apiClient.delete(`/workspaces/${workspaceId}/members/${userId}`);
}

export function activateMember(
  apiClient: ApiClient,
  workspaceId: string,
  userId: string,
  isActive: boolean
): Promise<ApiResponse<any>> {
  return apiClient.put(`/workspaces/${workspaceId}/members/${userId}/activate`, { isActive });
}

export function updateWorkspace(
  apiClient: ApiClient,
  workspaceId: string,
  data: { name: string }
): Promise<ApiResponse<any>> {
  return apiClient.put(`/workspaces/${workspaceId}`, data);
}
```

---

### Task 7: Frontend — Create Workspace Hooks

**Files:**
- Create: `apps/frontend/src/hooks/useWorkspace.ts`

- [ ] **Step 1: Create the hooks file**

```typescript
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { useApiClient } from '@frontend/lib/api-client';
import * as workspaceApi from '@frontend/services/workspace';

export const workspaceQueryKeys = {
  members: (workspaceId: string) => ['workspace', 'members', workspaceId] as const,
};

export interface WorkspaceMember {
  userId: string;
  username: string;
  displayName?: string;
  role: string;
  isActive: boolean;
  createdAt: string;
}

export function useWorkspaceMembers(workspaceId: string | undefined) {
  const apiClient = useApiClient();

  return useQuery({
    queryKey: workspaceQueryKeys.members(workspaceId || ''),
    queryFn: async () => {
      const result = await workspaceApi.getWorkspaceMembers(apiClient, workspaceId!);
      if (result.error) throw result.error;
      return (result.data as any)?.data as WorkspaceMember[];
    },
    enabled: !!workspaceId,
    staleTime: 30_000,
  });
}

export function useCreateMember() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      workspaceId,
      ...data
    }: {
      workspaceId: string;
      username: string;
      password: string;
      displayName?: string;
      role?: string;
    }) => {
      const result = await workspaceApi.createMember(apiClient, workspaceId, data);
      if (result.error) throw result.error;
      return (result.data as any)?.data as WorkspaceMember;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: workspaceQueryKeys.members(variables.workspaceId),
      });
    },
  });
}

export function useBulkCreateMembers() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      workspaceId,
      members,
    }: {
      workspaceId: string;
      members: { username: string; password: string; displayName?: string; role?: string }[];
    }) => {
      const result = await workspaceApi.bulkCreateMembers(apiClient, workspaceId, members);
      if (result.error) throw result.error;
      return (result.data as any)?.data as WorkspaceMember[];
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: workspaceQueryKeys.members(variables.workspaceId),
      });
    },
  });
}

export function useUpdateMember() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      workspaceId,
      userId,
      ...data
    }: {
      workspaceId: string;
      userId: string;
      displayName?: string;
      role?: string;
      password?: string;
    }) => {
      const result = await workspaceApi.updateMember(apiClient, workspaceId, userId, data);
      if (result.error) throw result.error;
      return (result.data as any)?.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: workspaceQueryKeys.members(variables.workspaceId),
      });
    },
  });
}

export function useRemoveMember() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ workspaceId, userId }: { workspaceId: string; userId: string }) => {
      const result = await workspaceApi.removeMember(apiClient, workspaceId, userId);
      if (result.error) throw result.error;
      return (result.data as any)?.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: workspaceQueryKeys.members(variables.workspaceId),
      });
    },
  });
}

export function useActivateMember() {
  const apiClient = useApiClient();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      workspaceId,
      userId,
      isActive,
    }: {
      workspaceId: string;
      userId: string;
      isActive: boolean;
    }) => {
      const result = await workspaceApi.activateMember(apiClient, workspaceId, userId, isActive);
      if (result.error) throw result.error;
      return (result.data as any)?.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: workspaceQueryKeys.members(variables.workspaceId),
      });
    },
  });
}

export function useUpdateWorkspace() {
  const apiClient = useApiClient();

  return useMutation({
    mutationFn: async ({
      workspaceId,
      name,
    }: {
      workspaceId: string;
      name: string;
    }) => {
      const result = await workspaceApi.updateWorkspace(apiClient, workspaceId, { name });
      if (result.error) throw result.error;
      return (result.data as any)?.data;
    },
  });
}
```

---

### Task 8: Frontend — Team Management Page

**Files:**
- Create: `apps/frontend/src/pages/dashboard/team/page.tsx`

- [ ] **Step 1: Create the Team page**

```typescript
import { useState } from 'react';

import { t } from '@lingui/macro';
import { PlusIcon, UsersThree } from '@phosphor-icons/react';
import { motion } from 'framer-motion';

import { Badge } from '@frontend/components/Badge';
import { Button } from '@frontend/components/Button';
import {
  useWorkspaceMembers,
  useActivateMember,
  useRemoveMember,
  type WorkspaceMember,
} from '@frontend/hooks/useWorkspace';
import { cn } from '@frontend/lib/utils';
import { useAuthStore } from '@frontend/stores/auth';

import { AddMemberDialog } from './_dialog/AddMemberDialog';
import { BulkAddDialog } from './_dialog/BulkAddDialog';
import { EditMemberDialog } from './_dialog/EditMemberDialog';

const roleVariant = (role: string) => {
  switch (role) {
    case 'OWNER': return 'primary';
    case 'ADMIN': return 'warning';
    default: return 'secondary';
  }
};

export const TeamPage = () => {
  const { user } = useAuthStore();
  const workspaceId = user?.workspaceId;
  const { data: members, isLoading, error } = useWorkspaceMembers(workspaceId);
  const activateMember = useActivateMember();
  const removeMember = useRemoveMember();

  const [showAdd, setShowAdd] = useState(false);
  const [showBulkAdd, setShowBulkAdd] = useState(false);
  const [editingMember, setEditingMember] = useState<WorkspaceMember | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<WorkspaceMember | null>(null);

  const handleToggleActive = (member: WorkspaceMember) => {
    if (!workspaceId) return;
    activateMember.mutate({
      workspaceId,
      userId: member.userId,
      isActive: !member.isActive,
    });
  };

  const handleRemove = () => {
    if (!workspaceId || !confirmRemove) return;
    removeMember.mutate(
      { workspaceId, userId: confirmRemove.userId },
      { onSuccess: () => setConfirmRemove(null) }
    );
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t`Team`}</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setShowBulkAdd(true)}>
            <UsersThree size={16} className="mr-2" />
            {t`Bulk Add`}
          </Button>
          <Button onClick={() => setShowAdd(true)}>
            <PlusIcon size={16} className="mr-2" />
            {t`Add Member`}
          </Button>
        </div>
      </div>

      <div className="mt-6">
        {isLoading && (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <motion.div
                key={i}
                className="bg-muted h-14 animate-pulse rounded-md"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.1 }}
              />
            ))}
          </div>
        )}

        {error && (
          <div className="bg-error/10 text-error rounded-md p-4 text-sm">
            {t`Failed to load team members.`}
          </div>
        )}

        {!isLoading && !error && members && members.length > 0 && (
          <div className="border-border rounded-lg border">
            <table className="w-full">
              <thead>
                <tr className="border-border text-muted-foreground border-b text-left text-sm">
                  <th className="px-4 py-3 font-medium">{t`Username`}</th>
                  <th className="px-4 py-3 font-medium">{t`Display Name`}</th>
                  <th className="px-4 py-3 font-medium">{t`Role`}</th>
                  <th className="px-4 py-3 font-medium">{t`Status`}</th>
                  <th className="hidden px-4 py-3 font-medium md:table-cell">{t`Joined`}</th>
                  <th className="px-4 py-3 font-medium">{t`Actions`}</th>
                </tr>
              </thead>
              <tbody>
                {members.map((member: WorkspaceMember, index: number) => (
                  <motion.tr
                    key={member.userId}
                    className="border-border border-b transition-colors last:border-0"
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <td className="px-4 py-3 font-medium">{member.username}</td>
                    <td className="text-muted-foreground px-4 py-3 text-sm">
                      {member.displayName || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={roleVariant(member.role) as any}>{member.role}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={member.isActive ? 'success' : 'secondary'}>
                        {member.isActive ? t`Active` : t`Inactive`}
                      </Badge>
                    </td>
                    <td className="text-muted-foreground hidden px-4 py-3 text-sm md:table-cell">
                      {new Date(member.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      {member.role !== 'OWNER' && (
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditingMember(member)}
                          >
                            {t`Edit`}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleActive(member)}
                          >
                            {member.isActive ? t`Deactivate` : t`Activate`}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-error hover:text-error"
                            onClick={() => setConfirmRemove(member)}
                          >
                            {t`Remove`}
                          </Button>
                        </div>
                      )}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Confirm Remove Dialog */}
      {confirmRemove && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="bg-background border-border w-full max-w-sm rounded-lg border p-6 shadow-lg">
            <h3 className="text-lg font-semibold">{t`Remove Member`}</h3>
            <p className="text-muted-foreground mt-2 text-sm">
              {t`Remove ${confirmRemove.username} from the workspace? They will lose access to all projects and credentials.`}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirmRemove(null)}>{t`Cancel`}</Button>
              <Button variant="error" onClick={handleRemove} disabled={removeMember.isPending}>
                {removeMember.isPending ? t`Removing...` : t`Remove`}
              </Button>
            </div>
          </div>
        </div>
      )}

      <AddMemberDialog open={showAdd} onOpenChange={setShowAdd} workspaceId={workspaceId || ''} />
      <BulkAddDialog open={showBulkAdd} onOpenChange={setShowBulkAdd} workspaceId={workspaceId || ''} />
      {editingMember && (
        <EditMemberDialog
          open={!!editingMember}
          onOpenChange={(open) => !open && setEditingMember(null)}
          workspaceId={workspaceId || ''}
          member={editingMember}
        />
      )}
    </div>
  );
};
```

---

### Task 9: Frontend — Add Member Dialog

**Files:**
- Create: `apps/frontend/src/pages/dashboard/team/_dialog/AddMemberDialog.tsx`

- [ ] **Step 1: Create the dialog**

```typescript
import { useState } from 'react';

import { t } from '@lingui/macro';

import { Button } from '@frontend/components/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@frontend/components/Dialog';
import { useCreateMember } from '@frontend/hooks/useWorkspace';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
};

const inputClass =
  'border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2';

export const AddMemberDialog = ({ open, onOpenChange, workspaceId }: Props) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState('MEMBER');
  const createMember = useCreateMember();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createMember.mutateAsync({
        workspaceId,
        username,
        password,
        displayName: displayName || undefined,
        role,
      });
      setUsername('');
      setPassword('');
      setDisplayName('');
      setRole('MEMBER');
      onOpenChange(false);
    } catch {
      // error handled by mutation
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t`Add Member`}</DialogTitle>
          <DialogDescription>{t`Create a new account and add them to the workspace.`}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">{t`Username`}</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoFocus
              className={inputClass}
              placeholder={t`e.g., ethan`}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">{t`Password`}</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              className={inputClass}
              placeholder={t`Minimum 8 characters`}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">{t`Display Name`}</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className={inputClass}
              placeholder={t`Optional`}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">{t`Role`}</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className={inputClass}
            >
              <option value="MEMBER">{t`Member`}</option>
              <option value="ADMIN">{t`Admin`}</option>
            </select>
          </div>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t`Cancel`}
            </Button>
            <Button type="submit" disabled={!username.trim() || !password.trim() || createMember.isPending}>
              {createMember.isPending ? t`Creating...` : t`Add Member`}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
```

---

### Task 10: Frontend — Bulk Add Dialog

**Files:**
- Create: `apps/frontend/src/pages/dashboard/team/_dialog/BulkAddDialog.tsx`

- [ ] **Step 1: Create the bulk add dialog**

```typescript
import { useState } from 'react';

import { t } from '@lingui/macro';

import { Badge } from '@frontend/components/Badge';
import { Button } from '@frontend/components/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@frontend/components/Dialog';
import { useBulkCreateMembers } from '@frontend/hooks/useWorkspace';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
};

type ParsedMember = {
  username: string;
  password: string;
  displayName?: string;
};

const inputClass =
  'border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2';

function parseCsv(text: string): ParsedMember[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => {
      const [username, password, displayName] = line.split(',').map((s) => s.trim());
      return { username, password, displayName: displayName || undefined };
    })
    .filter((m) => m.username && m.password);
}

export const BulkAddDialog = ({ open, onOpenChange, workspaceId }: Props) => {
  const [csvText, setCsvText] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const bulkCreate = useBulkCreateMembers();

  const parsed = parseCsv(csvText);

  const handlePreview = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsed.length > 0) setShowPreview(true);
  };

  const handleSubmit = async () => {
    try {
      await bulkCreate.mutateAsync({
        workspaceId,
        members: parsed.map((m) => ({ ...m, role: 'MEMBER' })),
      });
      setCsvText('');
      setShowPreview(false);
      onOpenChange(false);
    } catch {
      // error handled by mutation
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); setShowPreview(false); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t`Bulk Add Members`}</DialogTitle>
          <DialogDescription>
            {t`One member per line: username,password,displayName (displayName optional)`}
          </DialogDescription>
        </DialogHeader>

        {!showPreview ? (
          <form onSubmit={handlePreview} className="space-y-4">
            <textarea
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              rows={6}
              className="border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex w-full rounded-md border px-3 py-2 font-mono text-sm focus-visible:outline-none focus-visible:ring-2"
              placeholder={`ethan,Pass1234,Ethan Nguyen\nsarah,Pass5678,Sarah Le\njohn,Pass9012`}
            />

            <div className="flex items-center justify-between">
              <span className="text-muted-foreground text-xs">
                {parsed.length} {t`members parsed`}
              </span>
              <div className="flex gap-3">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  {t`Cancel`}
                </Button>
                <Button type="submit" disabled={parsed.length === 0}>
                  {t`Preview`}
                </Button>
              </div>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="border-border max-h-[300px] overflow-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-border text-muted-foreground border-b text-left">
                    <th className="px-3 py-2 font-medium">{t`Username`}</th>
                    <th className="px-3 py-2 font-medium">{t`Display Name`}</th>
                    <th className="px-3 py-2 font-medium">{t`Role`}</th>
                  </tr>
                </thead>
                <tbody>
                  {parsed.map((m, i) => (
                    <tr key={i} className="border-border border-b last:border-0">
                      <td className="px-3 py-2 font-medium">{m.username}</td>
                      <td className="text-muted-foreground px-3 py-2">{m.displayName || '—'}</td>
                      <td className="px-3 py-2">
                        <Badge variant="secondary">MEMBER</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setShowPreview(false)}>
                {t`Back`}
              </Button>
              <Button onClick={handleSubmit} disabled={bulkCreate.isPending}>
                {bulkCreate.isPending ? t`Creating...` : t`Create ${parsed.length} Members`}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
```

---

### Task 11: Frontend — Edit Member Dialog

**Files:**
- Create: `apps/frontend/src/pages/dashboard/team/_dialog/EditMemberDialog.tsx`

- [ ] **Step 1: Create the edit dialog**

```typescript
import { useState } from 'react';

import { t } from '@lingui/macro';

import { Button } from '@frontend/components/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@frontend/components/Dialog';
import { useUpdateMember, type WorkspaceMember } from '@frontend/hooks/useWorkspace';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
  member: WorkspaceMember;
};

const inputClass =
  'border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2';

export const EditMemberDialog = ({ open, onOpenChange, workspaceId, member }: Props) => {
  const [displayName, setDisplayName] = useState(member.displayName || '');
  const [role, setRole] = useState(member.role);
  const [password, setPassword] = useState('');
  const updateMember = useUpdateMember();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateMember.mutateAsync({
        workspaceId,
        userId: member.userId,
        displayName: displayName !== (member.displayName || '') ? displayName : undefined,
        role: role !== member.role ? role : undefined,
        password: password || undefined,
      });
      onOpenChange(false);
    } catch {
      // error handled by mutation
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t`Edit Member`}</DialogTitle>
          <DialogDescription>{t`Update ${member.username}'s profile and permissions.`}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">{t`Display Name`}</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">{t`Role`}</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className={inputClass}
            >
              <option value="MEMBER">{t`Member`}</option>
              <option value="ADMIN">{t`Admin`}</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">{t`Reset Password`}</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
              placeholder={t`Leave blank to keep current`}
              minLength={8}
            />
          </div>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t`Cancel`}
            </Button>
            <Button type="submit" disabled={updateMember.isPending}>
              {updateMember.isPending ? t`Saving...` : t`Save Changes`}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
```

---

### Task 12: Frontend — Workspace Settings Page

**Files:**
- Create: `apps/frontend/src/pages/dashboard/settings/page.tsx`

- [ ] **Step 1: Create the settings page**

```typescript
import { useState } from 'react';

import { t } from '@lingui/macro';

import { Button } from '@frontend/components/Button';
import { useUpdateWorkspace, useWorkspaceMembers } from '@frontend/hooks/useWorkspace';
import { useAuthStore } from '@frontend/stores/auth';

const inputClass =
  'border-border bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-primary flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2';

export const SettingsPage = () => {
  const { user } = useAuthStore();
  const workspaceId = user?.workspaceId || '';
  const { data: members } = useWorkspaceMembers(workspaceId);
  const updateWorkspace = useUpdateWorkspace();

  const [name, setName] = useState('');
  const [initialized, setInitialized] = useState(false);

  // We don't have the workspace name in the store, so we'll allow editing directly
  if (!initialized && workspaceId) {
    setInitialized(true);
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await updateWorkspace.mutateAsync({ workspaceId, name: name.trim() });
  };

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">{t`Workspace Settings`}</h1>

      <div className="border-border mt-6 rounded-lg border p-6">
        <h2 className="text-lg font-semibold">{t`General`}</h2>

        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">{t`Workspace Name`}</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass}
              placeholder={t`Enter workspace name`}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">{t`Workspace ID`}</label>
            <input
              type="text"
              value={workspaceId}
              readOnly
              className={inputClass + ' cursor-not-allowed opacity-60'}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">{t`Members`}</label>
            <p className="text-muted-foreground text-sm">
              {members ? t`${members.length} members in this workspace` : '—'}
            </p>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={!name.trim() || updateWorkspace.isPending}>
              {updateWorkspace.isPending ? t`Saving...` : t`Save`}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
```

---

### Task 13: Frontend — Update Sidebar with Role-Based Navigation

**Files:**
- Modify: `apps/frontend/src/pages/dashboard/_components/Sidebar.tsx`

- [ ] **Step 1: Add Team and Settings nav items with role gating**

Add the new icon imports at the top:
```typescript
import { BriefcaseIcon, GearIcon, UsersThree } from '@phosphor-icons/react';
```

Replace the `navItems` array and add role-based filtering:

```typescript
const navItems = [
  { path: '/dashboard/projects', label: () => t`Projects`, icon: BriefcaseIcon, shortcut: '⇧P', roles: null },
  { path: '/dashboard/team', label: () => t`Team`, icon: UsersThree, shortcut: '⇧T', roles: ['OWNER', 'ADMIN'] },
  { path: '/dashboard/settings', label: () => t`Settings`, icon: GearIcon, shortcut: '⇧S', roles: ['OWNER'] },
];
```

In the `<nav>` section, filter items by role:

```typescript
{navItems
  .filter((item) => !item.roles || (user?.workspaceRole && item.roles.includes(user.workspaceRole)))
  .map((item) => {
```

Note: The `user` object is already available from `useAuth()` in the Sidebar. The `workspaceRole` field will be added in Task 5.

- [ ] **Step 2: Verify the Sidebar uses user.workspaceRole**

The `useAuth()` hook returns `user` from the auth store. After Task 5, the User type includes `workspaceRole`. No additional changes needed to the hook.

---

### Task 14: Frontend — Add Routes

**Files:**
- Modify: `apps/frontend/src/router/index.tsx`

- [ ] **Step 1: Add imports and routes**

Add imports:
```typescript
import { TeamPage } from '@frontend/pages/dashboard/team/page';
import { SettingsPage } from '@frontend/pages/dashboard/settings/page';
```

Inside the `<Route element={<DashboardLayout />}>` block, after the projects route, add:

```typescript
            <Route path="team" element={<TeamPage />} />
            <Route path="settings" element={<SettingsPage />} />
```

- [ ] **Step 2: Verify frontend compiles**

Run: `npx tsc --noEmit -p apps/frontend/tsconfig.json 2>&1 | grep "error TS" | head -5 || echo "No errors"`
Expected: No errors

---

### Task 15: End-to-End Verification

- [ ] **Step 1: Run the migration if not already done**

Run: `psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -f supabase/migrations/007_member_access_policies.sql`

- [ ] **Step 2: Start the dev servers**

Run: `pnpm run dev:all`

- [ ] **Step 3: Login as admin and verify Team page**

1. Go to http://localhost:3001/auth/login
2. Login as `admin` / `admin123`
3. Verify sidebar shows "Projects", "Team", "Settings" links
4. Click "Team" — should show members list with admin as OWNER
5. Click "Add Member" — create a test user `ethan` / `Pass1234` / `Ethan Nguyen` as MEMBER
6. Verify the member appears in the table

- [ ] **Step 4: Login as the new dev and verify access**

1. Open incognito/new browser
2. Login as `ethan` / `Pass1234`
3. Verify sidebar shows only "Projects" (no Team or Settings)
4. Verify projects page shows the workspace projects
5. Navigate to a project detail, verify vault unlock prompt works with shared super password `DimoriSuper2026`

- [ ] **Step 5: Test bulk add**

1. Login as admin
2. Go to Team page
3. Click "Bulk Add"
4. Paste: `sarah,Pass5678,Sarah Le\njohn,Pass9012`
5. Preview and confirm
6. Verify both users appear in the table

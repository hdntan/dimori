import { SupabaseService } from '@backend/supabase/supabase.service';
import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';

const BCRYPT_SALT_ROUNDS = 12;

@Injectable()
export class WorkspacesService {
  constructor(private readonly supabaseService: SupabaseService) {}

  async getUserWorkspaces(token: string) {
    const client = this.supabaseService.getClientWithToken(token);
    const { data, error } = await client
      .from('workspaces')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(`Failed to fetch workspaces: ${error.message}`);
    return data || [];
  }

  async createWorkspace(userId: string, name: string) {
    const client = this.supabaseService.getServiceRoleClient();

    // Create workspace
    const { data: workspace, error } = await client
      .from('workspaces')
      .insert({ owner_id: userId, name })
      .select()
      .single();

    if (error) throw new Error(`Failed to create workspace: ${error.message}`);

    // Add owner as member with OWNER role
    await client.from('workspace_members').insert({
      workspace_id: workspace.id,
      user_id: userId,
      role: 'OWNER',
    });

    return workspace;
  }

  async getOrCreateDefaultWorkspace(userId: string, username: string) {
    const client = this.supabaseService.getServiceRoleClient();

    // Check if user already has a workspace
    const { data: existing } = await client
      .from('workspace_members')
      .select('workspace_id')
      .eq('user_id', userId)
      .limit(1);

    if (existing && existing.length > 0) {
      const { data: workspace } = await client
        .from('workspaces')
        .select('*')
        .eq('id', existing[0].workspace_id)
        .single();
      return workspace;
    }

    // Create default workspace
    return this.createWorkspace(userId, `${username}'s Workspace`);
  }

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
    const results: any[] = [];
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
}

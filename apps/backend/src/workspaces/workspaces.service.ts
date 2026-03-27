import { SupabaseService } from '@backend/supabase/supabase.service';
import { Injectable } from '@nestjs/common';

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
}

import { SupabaseService } from '@backend/supabase/supabase.service';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ActivityService {
  constructor(private readonly supabaseService: SupabaseService) {}

  async logActivity(
    token: string,
    projectId: string,
    action: string,
    targetType?: string,
    targetId?: string,
    metadata?: Record<string, unknown>
  ) {
    const client = this.supabaseService.getClientWithToken(token);
    await client.from('project_activity').insert({
      project_id: projectId,
      action,
      target_type: targetType || null,
      target_id: targetId || null,
      metadata: metadata || {},
    });
  }

  async getProjectActivity(token: string, projectId: string, limit = 20, offset = 0) {
    const client = this.supabaseService.getClientWithToken(token);
    const { data, error } = await client
      .from('project_activity')
      .select('*')
      .eq('project_id', projectId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw new Error(`Failed to fetch activity: ${error.message}`);
    return data;
  }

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
}

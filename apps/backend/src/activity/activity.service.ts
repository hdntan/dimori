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
}

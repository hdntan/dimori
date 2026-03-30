import { SupabaseService } from '@backend/supabase/supabase.service';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ProjectsService {
  constructor(private readonly supabaseService: SupabaseService) {}

  async getWorkspaceProjects(token: string, workspaceId: string) {
    const client = this.supabaseService.getClientWithToken(token);

    const { data, error } = await client
      .from('projects')
      .select('*, project_services(count)')
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false });

    if (error) throw new Error(`Failed to fetch projects: ${error.message}`);
    return data?.map((p: any) => ({
      ...p,
      servicesCount: p.project_services?.[0]?.count ?? 0,
    }));
  }

  async getProjectById(token: string, projectId: string) {
    const client = this.supabaseService.getClientWithToken(token);

    const { data, error } = await client
      .from('projects')
      .select('*, project_services(count)')
      .eq('id', projectId)
      .is('deleted_at', null)
      .single();

    if (error || !data) throw new NotFoundException('Project not found');
    return {
      ...data,
      servicesCount: data.project_services?.[0]?.count ?? 0,
    };
  }

  async createProject(
    token: string,
    data: { workspaceId: string; name: string; description?: string; startDate?: string; endDate?: string }
  ) {
    const client = this.supabaseService.getClientWithToken(token);

    const { data: project, error } = await client
      .from('projects')
      .insert({
        workspace_id: data.workspaceId,
        name: data.name,
        description: data.description || null,
        start_date: data.startDate || null,
        end_date: data.endDate || null,
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create project: ${error.message}`);
    return project;
  }

  async updateProject(token: string, projectId: string, updates: Record<string, unknown>) {
    const client = this.supabaseService.getClientWithToken(token);

    const { data, error } = await client
      .from('projects')
      .update(updates)
      .eq('id', projectId)
      .select()
      .single();

    if (error) throw new Error(`Failed to update project: ${error.message}`);
    return data;
  }

  async deleteProject(token: string, projectId: string) {
    const client = this.supabaseService.getClientWithToken(token);

    // Soft delete project
    await client
      .from('projects')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', projectId);

    // Soft delete all its services
    const { data: services } = await client
      .from('project_services')
      .select('id')
      .eq('project_id', projectId);

    if (services?.length) {
      await client
        .from('project_services')
        .update({ deleted_at: new Date().toISOString() })
        .eq('project_id', projectId);
    }
  }
}

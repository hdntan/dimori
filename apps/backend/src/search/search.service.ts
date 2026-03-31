import { SupabaseService } from '@backend/supabase/supabase.service';
import { Injectable } from '@nestjs/common';

interface SearchFilters {
  type?: string;
  status?: string;
}

export interface SearchResults {
  projects: any[];
  services: any[];
  members: any[];
  envKeys: any[];
  servers: any[];
  domains: any[];
}

@Injectable()
export class SearchService {
  constructor(private readonly supabaseService: SupabaseService) {}

  async search(
    token: string,
    workspaceId: string,
    query: string,
    filters: SearchFilters = {}
  ): Promise<SearchResults> {
    const pattern = `%${query}%`;

    const [projects, services, members, envKeys, servers, domains] = await Promise.all([
      this.searchProjects(token, workspaceId, pattern, filters),
      this.searchServices(token, workspaceId, pattern, filters),
      this.searchMembers(workspaceId, query),
      this.searchEnvKeys(workspaceId, query),
      this.searchServers(workspaceId, pattern),
      this.searchDomains(workspaceId, pattern),
    ]);

    return { projects, services, members, envKeys, servers, domains };
  }

  private async searchProjects(
    token: string,
    workspaceId: string,
    pattern: string,
    filters: SearchFilters
  ) {
    const client = this.supabaseService.getClientWithToken(token);

    let queryBuilder = client
      .from('projects')
      .select('id, name, description, status, created_at')
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null)
      .or(`name.ilike.${pattern},description.ilike.${pattern}`)
      .limit(20);

    if (filters.status) {
      queryBuilder = queryBuilder.eq('status', filters.status);
    }

    const { data, error } = await queryBuilder;
    if (error) throw new Error(`Failed to search projects: ${error.message}`);
    return data ?? [];
  }

  private async searchServices(
    token: string,
    workspaceId: string,
    pattern: string,
    _filters: SearchFilters
  ) {
    const client = this.supabaseService.getClientWithToken(token);

    // Get workspace project IDs first
    const { data: wsProjects } = await client
      .from('projects')
      .select('id, name')
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null);

    if (!wsProjects || wsProjects.length === 0) return [];

    const projectIds = wsProjects.map((p: any) => p.id);
    const projectMap = Object.fromEntries(wsProjects.map((p: any) => [p.id, p.name]));

    const { data, error } = await client
      .from('project_services')
      .select('id, name, type, description, project_id')
      .in('project_id', projectIds)
      .is('deleted_at', null)
      .or(`name.ilike.${pattern},description.ilike.${pattern}`)
      .limit(20);

    if (error) throw new Error(`Failed to search services: ${error.message}`);
    return (data ?? []).map((s: any) => ({
      id: s.id,
      name: s.name,
      type: s.type,
      projectId: s.project_id,
      projectName: projectMap[s.project_id] || '',
    }));
  }

  private async searchMembers(workspaceId: string, query: string) {
    const serviceClient = this.supabaseService.getServiceRoleClient();
    const pattern = `%${query}%`;

    // Get workspace member user IDs first
    const { data: memberRows } = await serviceClient
      .from('workspace_members')
      .select('user_id, role')
      .eq('workspace_id', workspaceId);

    if (!memberRows || memberRows.length === 0) return [];

    const userIds = memberRows.map((m: any) => m.user_id);
    const roleMap = Object.fromEntries(memberRows.map((m: any) => [m.user_id, m.role]));

    const { data: users, error } = await serviceClient
      .from('users')
      .select('id, username, display_name')
      .in('id', userIds)
      .or(`username.ilike.${pattern},display_name.ilike.${pattern}`)
      .limit(20);

    if (error) throw new Error(`Failed to search members: ${error.message}`);
    return (users ?? []).map((u: any) => ({
      userId: u.id,
      username: u.username,
      displayName: u.display_name,
      role: roleMap[u.id] || 'MEMBER',
    }));
  }

  private async searchEnvKeys(workspaceId: string, query: string) {
    const serviceClient = this.supabaseService.getServiceRoleClient();
    const lowerQuery = query.toLowerCase();

    // Get workspace project IDs first
    const { data: wsProjects } = await serviceClient
      .from('projects')
      .select('id, name')
      .eq('workspace_id', workspaceId)
      .is('deleted_at', null);

    if (!wsProjects || wsProjects.length === 0) return [];

    const projectIds = wsProjects.map((p: any) => p.id);
    const projectMap = Object.fromEntries(wsProjects.map((p: any) => [p.id, p.name]));

    const { data, error } = await serviceClient
      .from('project_services')
      .select('id, name, env_encrypted, project_id')
      .in('project_id', projectIds)
      .is('deleted_at', null)
      .not('env_encrypted', 'is', null)
      .limit(100);

    if (error) throw new Error(`Failed to search env keys: ${error.message}`);

    const envKeys: any[] = [];
    for (const service of data ?? []) {
      if (!service.env_encrypted || typeof service.env_encrypted !== 'object') continue;
      const keys = Object.keys(service.env_encrypted as Record<string, unknown>);
      for (const key of keys) {
        if (key.toLowerCase().includes(lowerQuery)) {
          envKeys.push({
            key,
            serviceId: service.id,
            serviceName: service.name,
            projectId: service.project_id,
            projectName: projectMap[service.project_id] || '',
          });
        }
        if (envKeys.length >= 20) break;
      }
      if (envKeys.length >= 20) break;
    }

    return envKeys;
  }

  private async searchServers(workspaceId: string, pattern: string) {
    const client = this.supabaseService.getServiceRoleClient();
    const { data, error } = await client
      .from('servers')
      .select('id, name, ip_address, provider, status, region')
      .eq('workspace_id', workspaceId)
      .or(`name.ilike.${pattern},ip_address.ilike.${pattern},region.ilike.${pattern}`)
      .limit(20);

    if (error) throw new Error(`Failed to search servers: ${error.message}`);
    return data ?? [];
  }

  private async searchDomains(workspaceId: string, pattern: string) {
    const client = this.supabaseService.getServiceRoleClient();
    const { data, error } = await client
      .from('domains')
      .select('id, domain_name, registrar, ssl_status, dns_provider')
      .eq('workspace_id', workspaceId)
      .or(`domain_name.ilike.${pattern},registrar.ilike.${pattern},dns_provider.ilike.${pattern}`)
      .limit(20);

    if (error) throw new Error(`Failed to search domains: ${error.message}`);
    return data ?? [];
  }
}

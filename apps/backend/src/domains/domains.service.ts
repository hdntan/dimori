import { SupabaseService } from '@backend/supabase/supabase.service';
import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateDomainDto, UpdateDomainDto } from './dto/domain.dto';

@Injectable()
export class DomainsService {
  constructor(private readonly supabaseService: SupabaseService) {}

  async getDomains(workspaceId: string) {
    const client = this.supabaseService.getServiceRoleClient();
    const { data, error } = await client
      .from('domains')
      .select('*, servers(id, name, ip_address)')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(`Failed to fetch domains: ${error.message}`);
    return data || [];
  }

  async getDomain(workspaceId: string, domainId: string) {
    const client = this.supabaseService.getServiceRoleClient();
    const { data, error } = await client
      .from('domains')
      .select('*, servers(id, name, ip_address)')
      .eq('id', domainId)
      .eq('workspace_id', workspaceId)
      .single();

    if (error || !data) throw new NotFoundException('Domain not found');
    return data;
  }

  async createDomain(workspaceId: string, userId: string, dto: CreateDomainDto) {
    const client = this.supabaseService.getServiceRoleClient();
    const { data, error } = await client
      .from('domains')
      .insert({
        workspace_id: workspaceId,
        domain_name: dto.domainName,
        registrar: dto.registrar || null,
        server_id: dto.serverId || null,
        ssl_status: dto.sslStatus || 'NONE',
        expiry_date: dto.expiryDate || null,
        dns_provider: dto.dnsProvider || null,
        notes: dto.notes || null,
        created_by: userId,
      })
      .select('*, servers(id, name, ip_address)')
      .single();

    if (error) throw new Error(`Failed to create domain: ${error.message}`);
    return data;
  }

  async updateDomain(workspaceId: string, domainId: string, dto: UpdateDomainDto) {
    const client = this.supabaseService.getServiceRoleClient();

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (dto.domainName !== undefined) updates.domain_name = dto.domainName;
    if (dto.registrar !== undefined) updates.registrar = dto.registrar;
    if (dto.serverId !== undefined) updates.server_id = dto.serverId;
    if (dto.sslStatus !== undefined) updates.ssl_status = dto.sslStatus;
    if (dto.expiryDate !== undefined) updates.expiry_date = dto.expiryDate;
    if (dto.dnsProvider !== undefined) updates.dns_provider = dto.dnsProvider;
    if (dto.notes !== undefined) updates.notes = dto.notes;

    const { data, error } = await client
      .from('domains')
      .update(updates)
      .eq('id', domainId)
      .eq('workspace_id', workspaceId)
      .select('*, servers(id, name, ip_address)')
      .single();

    if (error || !data) throw new NotFoundException('Domain not found');
    return data;
  }

  async deleteDomain(workspaceId: string, domainId: string) {
    const client = this.supabaseService.getServiceRoleClient();
    const { error } = await client
      .from('domains')
      .delete()
      .eq('id', domainId)
      .eq('workspace_id', workspaceId);

    if (error) throw new Error(`Failed to delete domain: ${error.message}`);
  }
}

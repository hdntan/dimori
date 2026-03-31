import { SupabaseService } from '@backend/supabase/supabase.service';
import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateServerDto, UpdateServerDto } from './dto/server.dto';

@Injectable()
export class ServersService {
  constructor(private readonly supabaseService: SupabaseService) {}

  async getServers(workspaceId: string) {
    const client = this.supabaseService.getServiceRoleClient();
    const { data, error } = await client
      .from('servers')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(`Failed to fetch servers: ${error.message}`);
    return data || [];
  }

  async getServer(workspaceId: string, serverId: string) {
    const client = this.supabaseService.getServiceRoleClient();
    const { data, error } = await client
      .from('servers')
      .select('*')
      .eq('id', serverId)
      .eq('workspace_id', workspaceId)
      .single();

    if (error || !data) throw new NotFoundException('Server not found');
    return data;
  }

  async createServer(workspaceId: string, userId: string, dto: CreateServerDto) {
    const client = this.supabaseService.getServiceRoleClient();
    const { data, error } = await client
      .from('servers')
      .insert({
        workspace_id: workspaceId,
        name: dto.name,
        ip_address: dto.ipAddress,
        provider: dto.provider,
        ssh_user: dto.sshUser || null,
        ssh_port: dto.sshPort ?? 22,
        os: dto.os || null,
        cpu: dto.cpu || null,
        ram: dto.ram || null,
        disk: dto.disk || null,
        region: dto.region || null,
        monthly_cost: dto.monthlyCost ?? null,
        expiry_date: dto.expiryDate || null,
        status: dto.status || 'ACTIVE',
        notes: dto.notes || null,
        created_by: userId,
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create server: ${error.message}`);
    return data;
  }

  async updateServer(workspaceId: string, serverId: string, dto: UpdateServerDto) {
    const client = this.supabaseService.getServiceRoleClient();

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (dto.name !== undefined) updates.name = dto.name;
    if (dto.ipAddress !== undefined) updates.ip_address = dto.ipAddress;
    if (dto.provider !== undefined) updates.provider = dto.provider;
    if (dto.sshUser !== undefined) updates.ssh_user = dto.sshUser;
    if (dto.sshPort !== undefined) updates.ssh_port = dto.sshPort;
    if (dto.os !== undefined) updates.os = dto.os;
    if (dto.cpu !== undefined) updates.cpu = dto.cpu;
    if (dto.ram !== undefined) updates.ram = dto.ram;
    if (dto.disk !== undefined) updates.disk = dto.disk;
    if (dto.region !== undefined) updates.region = dto.region;
    if (dto.monthlyCost !== undefined) updates.monthly_cost = dto.monthlyCost;
    if (dto.expiryDate !== undefined) updates.expiry_date = dto.expiryDate;
    if (dto.status !== undefined) updates.status = dto.status;
    if (dto.notes !== undefined) updates.notes = dto.notes;

    const { data, error } = await client
      .from('servers')
      .update(updates)
      .eq('id', serverId)
      .eq('workspace_id', workspaceId)
      .select()
      .single();

    if (error || !data) throw new NotFoundException('Server not found');
    return data;
  }

  async deleteServer(workspaceId: string, serverId: string) {
    const client = this.supabaseService.getServiceRoleClient();
    const { error } = await client
      .from('servers')
      .delete()
      .eq('id', serverId)
      .eq('workspace_id', workspaceId);

    if (error) throw new Error(`Failed to delete server: ${error.message}`);
  }
}

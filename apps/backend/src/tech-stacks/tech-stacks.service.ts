import { SupabaseService } from '@backend/supabase/supabase.service';
import { ConflictException, Injectable } from '@nestjs/common';
import { CreateTechStackDto } from './dto/tech-stack.dto';

@Injectable()
export class TechStacksService {
  constructor(private readonly supabaseService: SupabaseService) {}

  async getTechStacks(workspaceId: string) {
    const client = this.supabaseService.getServiceRoleClient();
    const { data, error } = await client
      .from('tech_stacks')
      .select('*')
      .eq('workspace_id', workspaceId)
      .order('name', { ascending: true });

    if (error) throw new Error(`Failed to fetch tech stacks: ${error.message}`);
    return data || [];
  }

  async createTechStack(workspaceId: string, dto: CreateTechStackDto) {
    const client = this.supabaseService.getServiceRoleClient();
    const { data, error } = await client
      .from('tech_stacks')
      .insert({
        workspace_id: workspaceId,
        name: dto.name.trim(),
        color: dto.color || 'slate',
      })
      .select()
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new ConflictException('Tech stack already exists in this workspace');
      }
      throw new Error(`Failed to create tech stack: ${error.message}`);
    }
    return data;
  }

  async deleteTechStack(workspaceId: string, techStackId: string) {
    const client = this.supabaseService.getServiceRoleClient();
    const { error } = await client
      .from('tech_stacks')
      .delete()
      .eq('id', techStackId)
      .eq('workspace_id', workspaceId);

    if (error) throw new Error(`Failed to delete tech stack: ${error.message}`);
  }
}

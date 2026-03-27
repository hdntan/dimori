import { CryptoService, EncryptedPayload } from '@backend/vault/crypto.service';
import { VaultService } from '@backend/vault/vault.service';
import { SupabaseService } from '@backend/supabase/supabase.service';
import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';

@Injectable()
export class ProjectServicesService {
  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly cryptoService: CryptoService,
    private readonly vaultService: VaultService
  ) {}

  async getProjectServices(token: string, projectId: string) {
    const client = this.supabaseService.getClientWithToken(token);
    const { data, error } = await client
      .from('project_services')
      .select('*')
      .eq('project_id', projectId)
      .is('deleted_at', null)
      .order('sort_order', { ascending: true });

    if (error) throw new Error(`Failed to fetch services: ${error.message}`);
    return data;
  }

  async getServiceById(token: string, projectId: string, serviceId: string) {
    const client = this.supabaseService.getClientWithToken(token);
    const { data, error } = await client
      .from('project_services')
      .select('*')
      .eq('id', serviceId)
      .eq('project_id', projectId)
      .is('deleted_at', null)
      .single();

    if (error || !data) throw new NotFoundException('Service not found');
    return data;
  }

  async createService(token: string, projectId: string, dto: Record<string, unknown>) {
    const client = this.supabaseService.getClientWithToken(token);
    const { data, error } = await client
      .from('project_services')
      .insert({
        project_id: projectId,
        name: dto.name,
        type: dto.type || 'OTHER',
        description: dto.description || null,
        server_info: dto.serverInfo || null,
        ssh_command: dto.sshCommand || null,
        tech_stack: dto.techStack || [],
        urls: dto.urls || {},
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create service: ${error.message}`);
    return data;
  }

  async updateService(
    token: string,
    projectId: string,
    serviceId: string,
    dto: Record<string, unknown>
  ) {
    const client = this.supabaseService.getClientWithToken(token);
    const updates: Record<string, unknown> = {};

    if (dto.name !== undefined) updates.name = dto.name;
    if (dto.type !== undefined) updates.type = dto.type;
    if (dto.description !== undefined) updates.description = dto.description;
    if (dto.serverInfo !== undefined) updates.server_info = dto.serverInfo;
    if (dto.sshCommand !== undefined) updates.ssh_command = dto.sshCommand;
    if (dto.techStack !== undefined) updates.tech_stack = dto.techStack;
    if (dto.urls !== undefined) updates.urls = dto.urls;
    if (dto.sortOrder !== undefined) updates.sort_order = dto.sortOrder;

    const { data, error } = await client
      .from('project_services')
      .update(updates)
      .eq('id', serviceId)
      .eq('project_id', projectId)
      .select()
      .single();

    if (error) throw new Error(`Failed to update service: ${error.message}`);
    return data;
  }

  async deleteService(token: string, projectId: string, serviceId: string) {
    const client = this.supabaseService.getClientWithToken(token);
    await client
      .from('project_services')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', serviceId)
      .eq('project_id', projectId);
  }

  async encryptSecret(
    token: string,
    projectId: string,
    serviceId: string,
    field: 'env' | 'credentials',
    environment: string,
    content: string,
    superPassword: string
  ) {
    // Verify vault password first
    const service = await this.getServiceById(token, projectId, serviceId);
    // Get workspace_id through project
    const client = this.supabaseService.getClientWithToken(token);
    const { data: project } = await client
      .from('projects')
      .select('workspace_id')
      .eq('id', projectId)
      .single();
    if (!project) throw new NotFoundException('Project not found');

    const { valid } = await this.vaultService.verifyPassword(
      token,
      project.workspace_id,
      superPassword
    );
    if (!valid) throw new UnauthorizedException('Invalid vault password');

    // Save current version before overwriting (env only)
    if (field === 'env') {
      const column = 'env_encrypted';
      const currentData = (service as any)[column] as Record<string, any>;
      if (currentData?.[environment]?.ciphertext) {
        const svcClient = this.supabaseService.getServiceRoleClient();
        // Get next version number
        const { data: versions } = await svcClient
          .from('env_versions')
          .select('version_number')
          .eq('service_id', serviceId)
          .eq('environment', environment)
          .order('version_number', { ascending: false })
          .limit(1);

        const nextVersion = (versions?.[0]?.version_number ?? 0) + 1;
        await svcClient.from('env_versions').insert({
          service_id: serviceId,
          environment,
          version_number: nextVersion,
          encrypted_content: currentData[environment],
        });
      }
    }

    // Encrypt the new content
    const encrypted = await this.cryptoService.encrypt(content, superPassword);

    // Update the appropriate JSONB field
    const column = field === 'env' ? 'env_encrypted' : 'credentials_encrypted';
    const currentValue = (service as any)[column] || {};
    const updated = { ...currentValue, [environment]: encrypted };

    await client
      .from('project_services')
      .update({ [column]: updated })
      .eq('id', serviceId);

    return { message: 'Secret encrypted and saved' };
  }

  async decryptSecret(
    token: string,
    projectId: string,
    serviceId: string,
    field: 'env' | 'credentials',
    environment: string,
    superPassword: string
  ) {
    const service = await this.getServiceById(token, projectId, serviceId);
    const column = field === 'env' ? 'env_encrypted' : 'credentials_encrypted';
    const encryptedData = (service as any)[column] as Record<string, EncryptedPayload>;

    if (!encryptedData?.[environment]?.ciphertext) {
      return { content: null };
    }

    // Verify password
    const client = this.supabaseService.getClientWithToken(token);
    const { data: project } = await client
      .from('projects')
      .select('workspace_id')
      .eq('id', projectId)
      .single();
    if (!project) throw new NotFoundException('Project not found');

    const { valid } = await this.vaultService.verifyPassword(
      token,
      project.workspace_id,
      superPassword
    );
    if (!valid) throw new UnauthorizedException('Invalid vault password');

    const plaintext = await this.cryptoService.decrypt(encryptedData[environment], superPassword);
    return { content: plaintext };
  }

  async batchDecrypt(token: string, projectId: string, superPassword: string) {
    const services = await this.getProjectServices(token, projectId);

    // Verify password once
    const client = this.supabaseService.getClientWithToken(token);
    const { data: project } = await client
      .from('projects')
      .select('workspace_id')
      .eq('id', projectId)
      .single();
    if (!project) throw new NotFoundException('Project not found');

    const { valid } = await this.vaultService.verifyPassword(
      token,
      project.workspace_id,
      superPassword
    );
    if (!valid) throw new UnauthorizedException('Invalid vault password');

    // Decrypt all services
    const results: Record<
      string,
      { env: Record<string, string | null>; credentials: Record<string, string | null> }
    > = {};

    for (const svc of services || []) {
      const envDecrypted: Record<string, string | null> = {};
      const credDecrypted: Record<string, string | null> = {};

      // Decrypt env
      const envData = (svc as any).env_encrypted as Record<string, EncryptedPayload> | null;
      if (envData) {
        for (const [env, payload] of Object.entries(envData)) {
          if (payload?.ciphertext) {
            envDecrypted[env] = await this.cryptoService.decrypt(payload, superPassword);
          }
        }
      }

      // Decrypt credentials
      const credData = (svc as any).credentials_encrypted as Record<
        string,
        EncryptedPayload
      > | null;
      if (credData) {
        for (const [env, payload] of Object.entries(credData)) {
          if (payload?.ciphertext) {
            credDecrypted[env] = await this.cryptoService.decrypt(payload, superPassword);
          }
        }
      }

      results[svc.id] = { env: envDecrypted, credentials: credDecrypted };
    }

    return results;
  }

  // Env version history
  async getEnvVersions(token: string, serviceId: string, environment: string) {
    const client = this.supabaseService.getServiceRoleClient();
    const { data } = await client
      .from('env_versions')
      .select('id, version_number, created_by, created_at')
      .eq('service_id', serviceId)
      .eq('environment', environment)
      .order('version_number', { ascending: false });
    return data || [];
  }

  async decryptEnvVersion(token: string, versionId: string, superPassword: string) {
    const client = this.supabaseService.getServiceRoleClient();
    const { data: version } = await client
      .from('env_versions')
      .select('encrypted_content')
      .eq('id', versionId)
      .single();

    if (!version) throw new NotFoundException('Version not found');

    const plaintext = await this.cryptoService.decrypt(
      version.encrypted_content as any,
      superPassword
    );
    return { content: plaintext };
  }
}

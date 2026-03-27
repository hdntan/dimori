import { CryptoService } from '@backend/vault/crypto.service';
import { SupabaseService } from '@backend/supabase/supabase.service';
import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';

@Injectable()
export class VaultService {
  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly cryptoService: CryptoService
  ) {}

  async getVaultStatus(token: string, workspaceId: string) {
    // Use service role to check existence (vault RLS is owner-only)
    const client = this.supabaseService.getServiceRoleClient();
    const { data } = await client
      .from('workspace_vault')
      .select('workspace_id')
      .eq('workspace_id', workspaceId)
      .single();

    return {
      isConfigured: !!data,
      workspaceId,
    };
  }

  async setupVault(token: string, workspaceId: string, superPassword: string, userId?: string) {
    const client = this.supabaseService.getServiceRoleClient();

    // Check if vault already exists
    const { data: existing } = await client
      .from('workspace_vault')
      .select('workspace_id')
      .eq('workspace_id', workspaceId)
      .single();

    if (existing) {
      throw new ConflictException('Vault already configured for this workspace');
    }

    const passwordHash = await this.cryptoService.hashPassword(superPassword);
    const passwordSalt = this.cryptoService.generateSalt();

    const { error } = await client.from('workspace_vault').insert({
      workspace_id: workspaceId,
      password_hash: passwordHash,
      password_salt: passwordSalt,
      created_by: userId || 'system',
    });

    if (error) {
      console.error('[VaultService] Setup vault error:', error);
      throw new Error(`Failed to setup vault: ${error.message}`);
    }
  }

  async verifyPassword(token: string, workspaceId: string, superPassword: string) {
    const client = this.supabaseService.getServiceRoleClient();

    const { data: vault } = await client
      .from('workspace_vault')
      .select('password_hash, password_salt')
      .eq('workspace_id', workspaceId)
      .single();

    if (!vault) {
      throw new UnauthorizedException('Vault not configured');
    }

    const valid = await this.cryptoService.verifyPassword(superPassword, vault.password_hash);
    return { valid, salt: vault.password_salt };
  }

  async getVaultSalt(workspaceId: string): Promise<string> {
    const client = this.supabaseService.getServiceRoleClient();
    const { data } = await client
      .from('workspace_vault')
      .select('password_salt')
      .eq('workspace_id', workspaceId)
      .single();

    if (!data) throw new Error('Vault not found');
    return data.password_salt;
  }

  async changePassword(
    token: string,
    workspaceId: string,
    currentPassword: string,
    newPassword: string
  ) {
    // Verify current password
    const { valid } = await this.verifyPassword(token, workspaceId, currentPassword);
    if (!valid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const client = this.supabaseService.getServiceRoleClient();

    // Get all encrypted services in this workspace
    const { data: services } = await client
      .from('project_services')
      .select('id, env_encrypted, credentials_encrypted, project_id')
      .in(
        'project_id',
        (await client.from('projects').select('id').eq('workspace_id', workspaceId)).data?.map(
          (p: any) => p.id
        ) || []
      );

    // Re-encrypt each service's data with new password
    for (const svc of services || []) {
      const updates: Record<string, unknown> = {};

      // Re-encrypt env_encrypted
      if (svc.env_encrypted && Object.keys(svc.env_encrypted).length > 0) {
        const reEncrypted: Record<string, unknown> = {};
        for (const [env, payload] of Object.entries(svc.env_encrypted as Record<string, any>)) {
          if (payload?.ciphertext) {
            const plaintext = await this.cryptoService.decrypt(payload, currentPassword);
            reEncrypted[env] = await this.cryptoService.encrypt(plaintext, newPassword);
          }
        }
        updates.env_encrypted_v2 = reEncrypted;
      }

      // Re-encrypt credentials_encrypted
      if (svc.credentials_encrypted && Object.keys(svc.credentials_encrypted).length > 0) {
        const reEncrypted: Record<string, unknown> = {};
        for (const [env, payload] of Object.entries(
          svc.credentials_encrypted as Record<string, any>
        )) {
          if (payload?.ciphertext) {
            const plaintext = await this.cryptoService.decrypt(payload, currentPassword);
            reEncrypted[env] = await this.cryptoService.encrypt(plaintext, newPassword);
          }
        }
        updates.credentials_encrypted_v2 = reEncrypted;
      }

      if (Object.keys(updates).length > 0) {
        await client.from('project_services').update(updates).eq('id', svc.id);
      }
    }

    // Atomic swap via RPC
    const newHash = await this.cryptoService.hashPassword(newPassword);
    const newSalt = this.cryptoService.generateSalt();

    await client.rpc('rotate_vault_key', {
      _workspace_id: workspaceId,
      _new_hash: newHash,
      _new_salt: newSalt,
    });
  }
}

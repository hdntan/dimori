import { SupabaseService } from '@backend/supabase/supabase.service';
import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';

const BCRYPT_SALT_ROUNDS = 12;

export interface UserProfile {
  id: string;
  username: string;
  displayName?: string;
  workspaceId?: string;
  workspaceRole?: string;
}

export interface AuthResponse {
  accessToken: string;
  user: UserProfile;
}

@Injectable()
export class AuthService {
  private jwtSecret: string;
  private jwtExpiresIn: string;

  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly configService: ConfigService
  ) {
    this.jwtSecret = this.configService.get<string>('JWT_SECRET') ?? '';
    this.jwtExpiresIn = this.configService.get<string>('JWT_EXPIRES_IN') ?? '7d';

    if (!this.jwtSecret) {
      throw new Error('JWT_SECRET is not configured. Set it in your .env file.');
    }
  }

  async register(username: string, password: string, displayName?: string): Promise<AuthResponse> {
    const client = this.supabaseService.getServiceRoleClient();

    // Check if username already exists
    const { data: existing } = await client
      .from('users')
      .select('id')
      .eq('username', username.toLowerCase())
      .single();

    if (existing) {
      throw new ConflictException('Username already taken');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    // Insert user
    const { data: user, error } = await client
      .from('users')
      .insert({
        username: username.toLowerCase(),
        password_hash: passwordHash,
        display_name: displayName || null,
      })
      .select('id, username, display_name')
      .single();

    if (error || !user) {
      throw new Error(`Failed to create user: ${error?.message}`);
    }

    // Auto-create default workspace for new user
    const { data: workspace } = await client
      .from('workspaces')
      .insert({ owner_id: user.id, name: `${user.username}'s Workspace` })
      .select('id')
      .single();

    if (workspace) {
      await client.from('workspace_members').insert({
        workspace_id: workspace.id,
        user_id: user.id,
        role: 'OWNER',
      });
    }

    const profile: UserProfile = {
      id: user.id,
      username: user.username,
      displayName: user.display_name,
      workspaceId: workspace?.id,
    };

    const accessToken = this.generateJwt(profile);

    return { accessToken, user: profile };
  }

  async login(username: string, password: string): Promise<AuthResponse> {
    const client = this.supabaseService.getServiceRoleClient();

    // Find user by username (use service role to bypass RLS)
    const { data: user, error } = await client
      .from('users')
      .select('id, username, password_hash, display_name, is_active')
      .eq('username', username.toLowerCase())
      .single();

    if (error || !user) {
      throw new UnauthorizedException('Invalid username or password');
    }

    if (!user.is_active) {
      throw new UnauthorizedException('Account is deactivated');
    }

    // Verify password
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      throw new UnauthorizedException('Invalid username or password');
    }

    // Update last login
    await client
      .from('users')
      .update({ last_login_at: new Date().toISOString() })
      .eq('id', user.id);

    // Get user's workspace
    const { data: membership } = await client
      .from('workspace_members')
      .select('workspace_id, role')
      .eq('user_id', user.id)
      .limit(1)
      .single();

    const profile: UserProfile = {
      id: user.id,
      username: user.username,
      displayName: user.display_name,
      workspaceId: membership?.workspace_id,
      workspaceRole: membership?.role || null,
    };

    const accessToken = this.generateJwt(profile);

    return { accessToken, user: profile };
  }

  async getProfile(userId: string): Promise<UserProfile> {
    const client = this.supabaseService.getServiceRoleClient();

    const { data: user, error } = await client
      .from('users')
      .select('id, username, display_name')
      .eq('id', userId)
      .single();

    if (error || !user) {
      throw new UnauthorizedException('User not found');
    }

    const { data: membership } = await client
      .from('workspace_members')
      .select('workspace_id, role')
      .eq('user_id', userId)
      .limit(1)
      .single();

    return {
      id: user.id,
      username: user.username,
      displayName: user.display_name,
      workspaceId: membership?.workspace_id,
      workspaceRole: membership?.role || null,
    };
  }

  async updateProfile(userId: string, data: { displayName?: string }): Promise<UserProfile> {
    const client = this.supabaseService.getServiceRoleClient();

    const updates: Record<string, unknown> = {};
    if (data.displayName !== undefined) updates.display_name = data.displayName;

    const { data: user, error } = await client
      .from('users')
      .update(updates)
      .eq('id', userId)
      .select('id, username, display_name')
      .single();

    if (error || !user) {
      throw new Error(`Failed to update profile: ${error?.message}`);
    }

    return {
      id: user.id,
      username: user.username,
      displayName: user.display_name,
    };
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    const client = this.supabaseService.getServiceRoleClient();

    // Fetch current hash
    const { data: user } = await client
      .from('users')
      .select('password_hash')
      .eq('id', userId)
      .single();

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    // Verify current password
    const valid = await bcrypt.compare(currentPassword, user.password_hash);
    if (!valid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    // Hash and update new password
    const newHash = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);
    await client.from('users').update({ password_hash: newHash }).eq('id', userId);
  }

  private generateJwt(user: UserProfile): string {
    return jwt.sign(
      {
        sub: user.id,
        username: user.username,
        role: 'authenticated',
        aud: 'authenticated',
      },
      this.jwtSecret,
      { expiresIn: this.jwtExpiresIn as jwt.SignOptions['expiresIn'] }
    );
  }
}

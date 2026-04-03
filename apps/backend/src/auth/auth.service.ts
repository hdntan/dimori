import { SupabaseService } from '@backend/supabase/supabase.service';
import { ConflictException, HttpException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import * as jwt from 'jsonwebtoken';

const BCRYPT_SALT_ROUNDS = 12;
const REFRESH_TOKEN_EXPIRY_DAYS = 30;

// Simple in-memory login rate limiter (QA Bug #3)
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const LOGIN_RATE_LIMIT = 10; // max attempts per window
const LOGIN_RATE_WINDOW = 15 * 60 * 1000; // 15 minutes

function checkLoginRateLimit(key: string): void {
  const now = Date.now();
  const record = loginAttempts.get(key);
  if (record && now < record.resetAt) {
    if (record.count >= LOGIN_RATE_LIMIT) {
      const retryAfter = Math.ceil((record.resetAt - now) / 1000);
      throw new HttpException(
        `Too many login attempts. Try again in ${retryAfter} seconds.`,
        429
      );
    }
    record.count++;
  } else {
    loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_RATE_WINDOW });
  }
  // Cleanup old entries periodically
  if (loginAttempts.size > 10000) {
    for (const [k, v] of loginAttempts) {
      if (now > v.resetAt) loginAttempts.delete(k);
    }
  }
}

export interface UserProfile {
  id: string;
  username: string;
  displayName?: string;
  workspaceId?: string;
  workspaceRole?: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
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
    this.jwtExpiresIn = this.configService.get<string>('JWT_EXPIRES_IN') ?? '15m';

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
        display_name: displayName ? displayName.replace(/<[^>]*>/g, '').trim().slice(0, 100) : null,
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
    const refreshToken = await this.createRefreshToken(profile.id);

    return { accessToken, refreshToken, user: profile };
  }

  async login(username: string, password: string): Promise<AuthResponse> {
    // Rate limit by username (QA Bug #3: brute force prevention)
    checkLoginRateLimit(username.toLowerCase());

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
    const refreshToken = await this.createRefreshToken(profile.id);

    return { accessToken, refreshToken, user: profile };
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
    if (data.displayName !== undefined) {
      // Strip HTML tags to prevent XSS (QA Bug #1)
      updates.display_name = data.displayName.replace(/<[^>]*>/g, '').trim().slice(0, 100) || null;
    }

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

    // Revoke all refresh tokens — forces re-login on other devices
    await this.revokeRefreshTokensForUser(userId);
  }

  async refreshAccessToken(refreshToken: string): Promise<AuthResponse> {
    const client = this.supabaseService.getServiceRoleClient();
    const tokenHash = this.hashToken(refreshToken);

    // Find valid refresh token
    const { data: storedToken } = await client
      .from('refresh_tokens')
      .select('id, user_id, expires_at, revoked')
      .eq('token_hash', tokenHash)
      .single();

    if (!storedToken || storedToken.revoked || new Date(storedToken.expires_at) < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // Revoke the used refresh token (rotation)
    await client.from('refresh_tokens').update({ revoked: true }).eq('id', storedToken.id);

    // Fire-and-forget cleanup of expired/revoked tokens
    this.cleanupExpiredTokens().catch(() => {});

    // Get user profile
    const profile = await this.getProfile(storedToken.user_id);

    // Issue new tokens
    const accessToken = this.generateJwt(profile);
    const newRefreshToken = await this.createRefreshToken(profile.id);

    return { accessToken, refreshToken: newRefreshToken, user: profile };
  }

  async cleanupExpiredTokens(): Promise<void> {
    const client = this.supabaseService.getServiceRoleClient();
    await client
      .from('refresh_tokens')
      .delete()
      .or(`revoked.eq.true,expires_at.lt.${new Date().toISOString()}`);
  }

  async revokeRefreshTokensForUser(userId: string): Promise<void> {
    const client = this.supabaseService.getServiceRoleClient();
    await client
      .from('refresh_tokens')
      .update({ revoked: true })
      .eq('user_id', userId)
      .eq('revoked', false);
  }

  private async createRefreshToken(userId: string): Promise<string> {
    const client = this.supabaseService.getServiceRoleClient();
    const rawToken = crypto.randomBytes(64).toString('hex');
    const tokenHash = this.hashToken(rawToken);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRY_DAYS);

    await client.from('refresh_tokens').insert({
      user_id: userId,
      token_hash: tokenHash,
      expires_at: expiresAt.toISOString(),
    });

    return rawToken;
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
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

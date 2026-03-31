import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AuthService } from './auth.service';
import { ConflictException, UnauthorizedException } from '@nestjs/common';

// Mock Supabase responses
const mockSupabaseClient = {
  from: vi.fn().mockReturnThis(),
  select: vi.fn().mockReturnThis(),
  insert: vi.fn().mockReturnThis(),
  update: vi.fn().mockReturnThis(),
  delete: vi.fn().mockReturnThis(),
  eq: vi.fn().mockReturnThis(),
  or: vi.fn().mockReturnThis(),
  limit: vi.fn().mockReturnThis(),
  single: vi.fn(),
};

const mockSupabaseService = {
  getServiceRoleClient: vi.fn(() => mockSupabaseClient),
  getClientWithToken: vi.fn(() => mockSupabaseClient),
};

const mockConfigService = {
  get: vi.fn((key: string) => {
    if (key === 'JWT_SECRET') return 'super-secret-jwt-token-with-at-least-32-characters-long';
    if (key === 'JWT_EXPIRES_IN') return '7d';
    return null;
  }),
};

describe('AuthService', () => {
  let authService: AuthService;

  beforeEach(() => {
    vi.clearAllMocks();
    authService = new AuthService(mockSupabaseService as any, mockConfigService as any);
  });

  describe('register', () => {
    it('creates user and returns tokens + profile', async () => {
      // First call: check username existence → not found
      mockSupabaseClient.single.mockResolvedValueOnce({ data: null, error: null });
      // Second call: insert user → success
      mockSupabaseClient.single.mockResolvedValueOnce({
        data: { id: 'uuid-1', username: 'testuser', display_name: null },
        error: null,
      });
      // Third call: create workspace → success
      mockSupabaseClient.single.mockResolvedValueOnce({
        data: { id: 'ws-1' },
        error: null,
      });

      const result = await authService.register('testuser', 'password123');

      expect(result.accessToken).toBeTruthy();
      expect(result.refreshToken).toBeTruthy();
      expect(result.user.username).toBe('testuser');
      expect(result.user.id).toBe('uuid-1');
    });

    it('throws ConflictException for duplicate username', async () => {
      // Username exists
      mockSupabaseClient.single.mockResolvedValueOnce({
        data: { id: 'existing-id' },
        error: null,
      });

      await expect(authService.register('existinguser', 'password123')).rejects.toThrow(
        ConflictException
      );
    });
  });

  describe('login', () => {
    it('returns tokens + profile for correct credentials', async () => {
      const bcrypt = await import('bcryptjs');
      const hash = await bcrypt.hash('password123', 12);

      // Find user
      mockSupabaseClient.single.mockResolvedValueOnce({
        data: {
          id: 'uuid-1',
          username: 'testuser',
          password_hash: hash,
          display_name: 'Test',
          is_active: true,
        },
        error: null,
      });

      // Workspace membership
      mockSupabaseClient.single.mockResolvedValueOnce({
        data: { workspace_id: 'ws-1', role: 'OWNER' },
        error: null,
      });

      const result = await authService.login('testuser', 'password123');

      expect(result.accessToken).toBeTruthy();
      expect(result.refreshToken).toBeTruthy();
      expect(result.user.username).toBe('testuser');
    });

    it('throws UnauthorizedException for wrong password', async () => {
      const bcrypt = await import('bcryptjs');
      const hash = await bcrypt.hash('correct-password', 12);

      mockSupabaseClient.single.mockResolvedValueOnce({
        data: {
          id: 'uuid-1',
          username: 'testuser',
          password_hash: hash,
          display_name: null,
          is_active: true,
        },
        error: null,
      });

      await expect(authService.login('testuser', 'wrong-password')).rejects.toThrow(
        UnauthorizedException
      );
    });

    it('throws UnauthorizedException for nonexistent username', async () => {
      mockSupabaseClient.single.mockResolvedValueOnce({
        data: null,
        error: { message: 'Not found' },
      });

      await expect(authService.login('nonexistent', 'password')).rejects.toThrow(
        UnauthorizedException
      );
    });

    it('throws UnauthorizedException for deactivated account', async () => {
      const bcrypt = await import('bcryptjs');
      const hash = await bcrypt.hash('password123', 12);

      mockSupabaseClient.single.mockResolvedValueOnce({
        data: {
          id: 'uuid-1',
          username: 'testuser',
          password_hash: hash,
          display_name: null,
          is_active: false,
        },
        error: null,
      });

      await expect(authService.login('testuser', 'password123')).rejects.toThrow(
        UnauthorizedException
      );
    });
  });

  describe('getProfile', () => {
    it('returns user profile', async () => {
      // User data
      mockSupabaseClient.single.mockResolvedValueOnce({
        data: { id: 'uuid-1', username: 'testuser', display_name: 'Test' },
        error: null,
      });
      // Workspace membership
      mockSupabaseClient.single.mockResolvedValueOnce({
        data: { workspace_id: 'ws-1', role: 'MEMBER' },
        error: null,
      });

      const profile = await authService.getProfile('uuid-1');

      expect(profile.id).toBe('uuid-1');
      expect(profile.username).toBe('testuser');
      expect(profile.displayName).toBe('Test');
    });

    it('throws UnauthorizedException for unknown user', async () => {
      mockSupabaseClient.single.mockResolvedValueOnce({
        data: null,
        error: { message: 'Not found' },
      });

      await expect(authService.getProfile('unknown-id')).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('changePassword', () => {
    it('throws UnauthorizedException for wrong current password', async () => {
      const bcrypt = await import('bcryptjs');
      const hash = await bcrypt.hash('current-password', 12);

      mockSupabaseClient.single.mockResolvedValueOnce({
        data: { password_hash: hash },
        error: null,
      });

      await expect(
        authService.changePassword('uuid-1', 'wrong-current', 'new-password')
      ).rejects.toThrow(UnauthorizedException);
    });

    it('updates password on valid current password', async () => {
      const bcrypt = await import('bcryptjs');
      const hash = await bcrypt.hash('current-password', 12);

      mockSupabaseClient.single.mockResolvedValueOnce({
        data: { password_hash: hash },
        error: null,
      });

      // Should not throw
      await authService.changePassword('uuid-1', 'current-password', 'new-password-123');
    });
  });
});

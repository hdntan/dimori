import { describe, it, expect, beforeEach, vi } from 'vitest';
import { VaultService } from './vault.service';
import { CryptoService } from './crypto.service';
import { ConflictException, UnauthorizedException } from '@nestjs/common';

const mockSupabaseClient = {
  from: vi.fn().mockReturnThis(),
  select: vi.fn().mockReturnThis(),
  insert: vi.fn().mockReturnThis(),
  update: vi.fn().mockReturnThis(),
  eq: vi.fn().mockReturnThis(),
  in: vi.fn().mockReturnThis(),
  single: vi.fn(),
  rpc: vi.fn(),
};

const mockSupabaseService = {
  getServiceRoleClient: vi.fn(() => mockSupabaseClient),
  getClientWithToken: vi.fn(() => mockSupabaseClient),
};

describe('VaultService', () => {
  let vaultService: VaultService;
  let cryptoService: CryptoService;

  beforeEach(() => {
    vi.clearAllMocks();
    cryptoService = new CryptoService();
    vaultService = new VaultService(mockSupabaseService as any, cryptoService);
  });

  describe('getVaultStatus', () => {
    // Test 11
    it('returns isConfigured: false when no vault exists', async () => {
      mockSupabaseClient.single.mockResolvedValueOnce({ data: null, error: null });
      const status = await vaultService.getVaultStatus('token', 'ws-1');
      expect(status.isConfigured).toBe(false);
    });

    // Test 12
    it('returns isConfigured: true when vault exists', async () => {
      mockSupabaseClient.single.mockResolvedValueOnce({
        data: { workspace_id: 'ws-1' },
        error: null,
      });
      const status = await vaultService.getVaultStatus('token', 'ws-1');
      expect(status.isConfigured).toBe(true);
    });
  });

  describe('setupVault', () => {
    // Test 13
    it('creates vault successfully', async () => {
      // No existing vault
      mockSupabaseClient.single.mockResolvedValueOnce({ data: null, error: null });
      // Insert succeeds
      mockSupabaseClient.insert.mockReturnValue({ error: null });

      await expect(
        vaultService.setupVault('token', 'ws-1', 'super-password-123')
      ).resolves.not.toThrow();
    });

    // Test 15
    it('throws ConflictException if vault already exists', async () => {
      mockSupabaseClient.single.mockResolvedValueOnce({
        data: { workspace_id: 'ws-1' },
        error: null,
      });

      await expect(vaultService.setupVault('token', 'ws-1', 'password')).rejects.toThrow(
        ConflictException
      );
    });
  });

  describe('verifyPassword', () => {
    // Test 16
    it('returns valid: true for correct password', async () => {
      const hash = await cryptoService.hashPassword('correct-password');
      mockSupabaseClient.single.mockResolvedValueOnce({
        data: { password_hash: hash, password_salt: 'somesalt' },
        error: null,
      });

      const result = await vaultService.verifyPassword('token', 'ws-1', 'correct-password');
      expect(result.valid).toBe(true);
    });

    // Test 17
    it('returns valid: false for wrong password', async () => {
      const hash = await cryptoService.hashPassword('correct-password');
      mockSupabaseClient.single.mockResolvedValueOnce({
        data: { password_hash: hash, password_salt: 'somesalt' },
        error: null,
      });

      const result = await vaultService.verifyPassword('token', 'ws-1', 'wrong-password');
      expect(result.valid).toBe(false);
    });

    it('throws when vault not configured', async () => {
      mockSupabaseClient.single.mockResolvedValueOnce({ data: null, error: null });

      await expect(vaultService.verifyPassword('token', 'ws-1', 'password')).rejects.toThrow(
        UnauthorizedException
      );
    });
  });
});

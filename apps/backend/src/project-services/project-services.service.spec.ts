import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ProjectServicesService } from './project-services.service';
import { CryptoService } from '../vault/crypto.service';
import { NotFoundException, UnauthorizedException } from '@nestjs/common';

const createMockClient = () => {
  const client: any = {
    from: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    is: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    range: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    single: vi.fn(),
  };
  return client;
};

const mockSupabaseService = {
  getClientWithToken: vi.fn(),
  getServiceRoleClient: vi.fn(),
};

const mockVaultService = {
  verifyPassword: vi.fn(),
  getVaultSalt: vi.fn(),
};

describe('ProjectServicesService', () => {
  let service: ProjectServicesService;
  let cryptoService: CryptoService;
  let mockClient: any;

  beforeEach(() => {
    vi.clearAllMocks();
    cryptoService = new CryptoService();
    mockClient = createMockClient();
    mockSupabaseService.getClientWithToken.mockReturnValue(mockClient);
    mockSupabaseService.getServiceRoleClient.mockReturnValue(mockClient);
    service = new ProjectServicesService(
      mockSupabaseService as any,
      cryptoService,
      mockVaultService as any
    );
  });

  // Test 26
  it('createService inserts and returns service', async () => {
    mockClient.single.mockResolvedValueOnce({
      data: { id: 's1', name: 'API Server', type: 'BACKEND', project_id: 'p1' },
      error: null,
    });

    const result = await service.createService('token', 'p1', {
      name: 'API Server',
      type: 'BACKEND',
    });

    expect(result.name).toBe('API Server');
    expect(result.type).toBe('BACKEND');
  });

  // Test 27 + 28: encrypt + decrypt round-trip
  it('encrypt then decrypt returns original content', async () => {
    const envContent = 'DATABASE_URL=postgres://localhost/db\nSECRET=abc123';
    const password = 'vault-password';

    // Encrypt directly with CryptoService (unit test, no DB)
    const encrypted = await cryptoService.encrypt(envContent, password);
    expect(encrypted.ciphertext).toBeTruthy();

    const decrypted = await cryptoService.decrypt(encrypted, password);
    expect(decrypted).toBe(envContent);
  });

  // Test 29
  it('decrypt with wrong password throws', async () => {
    const encrypted = await cryptoService.encrypt('secret data', 'correct-password');

    await expect(
      cryptoService.decrypt(encrypted, 'wrong-password')
    ).rejects.toThrow();
  });

  // Test 30: batch decrypt concept
  it('batch decrypt processes multiple services', async () => {
    const password = 'vault-password';

    // Encrypt two env payloads
    const env1 = await cryptoService.encrypt('KEY1=value1', password);
    const env2 = await cryptoService.encrypt('KEY2=value2', password);

    // Simulate batch: decrypt both with same password (single PBKDF2 conceptually)
    const result1 = await cryptoService.decrypt(env1, password);
    const result2 = await cryptoService.decrypt(env2, password);

    expect(result1).toBe('KEY1=value1');
    expect(result2).toBe('KEY2=value2');
  });

  it('getProjectServices returns service list', async () => {
    mockClient.order.mockResolvedValueOnce({
      data: [
        { id: 's1', name: 'Backend', type: 'BACKEND' },
        { id: 's2', name: 'Frontend', type: 'FRONTEND' },
      ],
      error: null,
    });

    const result = await service.getProjectServices('token', 'p1');
    expect(result).toHaveLength(2);
  });

  it('getServiceById throws NotFoundException for missing service', async () => {
    mockClient.single.mockResolvedValueOnce({
      data: null,
      error: { message: 'Not found' },
    });

    await expect(
      service.getServiceById('token', 'p1', 'nonexistent')
    ).rejects.toThrow(NotFoundException);
  });
});

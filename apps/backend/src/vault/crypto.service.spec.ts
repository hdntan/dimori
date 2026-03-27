import { describe, it, expect, beforeEach } from 'vitest';
import { CryptoService } from './crypto.service';

describe('CryptoService', () => {
  let cryptoService: CryptoService;

  beforeEach(() => {
    cryptoService = new CryptoService();
  });

  // Test 1
  it('deriveKey() returns 32-byte Buffer from password + salt', async () => {
    const salt = Buffer.from(cryptoService.generateSalt(), 'base64');
    const key = await cryptoService.deriveKey('test-password', salt);
    expect(key).toBeInstanceOf(Buffer);
    expect(key.length).toBe(32);
  });

  // Test 2
  it('encrypt() → decrypt() round-trip — plaintext matches', async () => {
    const plaintext = 'DATABASE_URL=postgres://localhost:5432/mydb\nAPI_KEY=secret123';
    const password = 'super-password';

    const encrypted = await cryptoService.encrypt(plaintext, password);
    expect(encrypted.ciphertext).toBeTruthy();
    expect(encrypted.iv).toBeTruthy();
    expect(encrypted.salt).toBeTruthy();

    const decrypted = await cryptoService.decrypt(encrypted, password);
    expect(decrypted).toBe(plaintext);
  });

  // Test 3
  it('decrypt() with wrong password throws error', async () => {
    const plaintext = 'SECRET=value';
    const encrypted = await cryptoService.encrypt(plaintext, 'correct-password');

    await expect(
      cryptoService.decrypt(encrypted, 'wrong-password')
    ).rejects.toThrow();
  });

  // Test 4
  it('decrypt() with tampered ciphertext — auth tag verification fails', async () => {
    const encrypted = await cryptoService.encrypt('some data', 'password');

    // Tamper with ciphertext
    const tampered = { ...encrypted };
    const buf = Buffer.from(tampered.ciphertext, 'base64');
    buf[0] = buf[0] ^ 0xff; // flip bits
    tampered.ciphertext = buf.toString('base64');

    await expect(
      cryptoService.decrypt(tampered, 'password')
    ).rejects.toThrow();
  });

  // Test 5
  it('decrypt() with malformed payload (missing iv) throws', async () => {
    const payload = { ciphertext: 'abc', iv: '', salt: 'def' };

    await expect(
      cryptoService.decrypt(payload, 'password')
    ).rejects.toThrow();
  });

  // Test 6
  it('encrypt() with empty string works (edge case)', async () => {
    const encrypted = await cryptoService.encrypt('', 'password');
    expect(encrypted.ciphertext).toBeTruthy();

    const decrypted = await cryptoService.decrypt(encrypted, 'password');
    expect(decrypted).toBe('');
  });

  // Test 7
  it('encrypt() with large input (100KB) works within reasonable time', async () => {
    const largeInput = 'A'.repeat(100 * 1024); // 100KB
    const start = Date.now();

    const encrypted = await cryptoService.encrypt(largeInput, 'password');
    const decrypted = await cryptoService.decrypt(encrypted, 'password');

    const elapsed = Date.now() - start;
    expect(decrypted).toBe(largeInput);
    expect(elapsed).toBeLessThan(10000); // under 10 seconds
  });

  // Test 8
  it('hashPassword() → verifyPassword() round-trip returns true', async () => {
    const password = 'my-secret-password';
    const hash = await cryptoService.hashPassword(password);

    expect(hash).toBeTruthy();
    expect(hash).not.toBe(password); // not plaintext

    const valid = await cryptoService.verifyPassword(password, hash);
    expect(valid).toBe(true);
  });

  // Test 9
  it('verifyPassword() with wrong password returns false', async () => {
    const hash = await cryptoService.hashPassword('correct-password');
    const valid = await cryptoService.verifyPassword('wrong-password', hash);
    expect(valid).toBe(false);
  });

  // Test 10
  it('generateSalt() returns non-empty base64 string', () => {
    const salt = cryptoService.generateSalt();
    expect(salt).toBeTruthy();
    expect(salt.length).toBeGreaterThan(0);
    // Verify it's valid base64
    const decoded = Buffer.from(salt, 'base64');
    expect(decoded.length).toBe(32); // 32 bytes
  });
});

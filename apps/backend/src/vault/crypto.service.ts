import { Injectable } from '@nestjs/common';
import * as crypto from 'crypto';
import * as bcrypt from 'bcryptjs';

const PBKDF2_ITERATIONS = 600_000;
const PBKDF2_DIGEST = 'sha512';
const KEY_LENGTH = 32; // 256 bits
const IV_LENGTH = 12; // 96 bits for GCM
const SALT_LENGTH = 32;
const AUTH_TAG_LENGTH = 16;
const BCRYPT_SALT_ROUNDS = 12;

export interface EncryptedPayload {
  ciphertext: string; // base64
  iv: string;         // base64
  salt: string;       // base64
}

@Injectable()
export class CryptoService {
  /**
   * Derive a 256-bit AES key from password + salt using PBKDF2
   */
  async deriveKey(password: string, salt: Buffer): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      crypto.pbkdf2(password, salt, PBKDF2_ITERATIONS, KEY_LENGTH, PBKDF2_DIGEST, (err, key) => {
        if (err) reject(err);
        else resolve(key);
      });
    });
  }

  /**
   * Encrypt plaintext with AES-256-GCM. Returns { ciphertext, iv, salt } as base64.
   */
  async encrypt(plaintext: string, password: string): Promise<EncryptedPayload> {
    const salt = crypto.randomBytes(SALT_LENGTH);
    const iv = crypto.randomBytes(IV_LENGTH);
    const key = await this.deriveKey(password, salt);

    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();

    // Append auth tag to ciphertext
    const ciphertextWithTag = Buffer.concat([encrypted, authTag]);

    return {
      ciphertext: ciphertextWithTag.toString('base64'),
      iv: iv.toString('base64'),
      salt: salt.toString('base64'),
    };
  }

  /**
   * Decrypt an EncryptedPayload with the given password.
   */
  async decrypt(payload: EncryptedPayload, password: string): Promise<string> {
    const ciphertextWithTag = Buffer.from(payload.ciphertext, 'base64');
    const iv = Buffer.from(payload.iv, 'base64');
    const salt = Buffer.from(payload.salt, 'base64');

    // Separate ciphertext and auth tag
    const ciphertext = ciphertextWithTag.subarray(0, ciphertextWithTag.length - AUTH_TAG_LENGTH);
    const authTag = ciphertextWithTag.subarray(ciphertextWithTag.length - AUTH_TAG_LENGTH);

    const key = await this.deriveKey(password, salt);

    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return decrypted.toString('utf8');
  }

  /**
   * Hash a password with bcrypt (for vault verification)
   */
  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
  }

  /**
   * Verify a password against a bcrypt hash
   */
  async verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  /**
   * Generate a random salt for PBKDF2 key derivation (stored in workspace_vault)
   */
  generateSalt(): string {
    return crypto.randomBytes(SALT_LENGTH).toString('base64');
  }
}

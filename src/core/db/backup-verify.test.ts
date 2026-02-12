import { describe, it, expect } from 'vitest';
import { BackupVerificationService } from '../services/BackupVerificationService';

describe('backup verification', () => {
  it('verifies backup shape', async () => {
    const svc = new BackupVerificationService();
    const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
    const backup = await svc.createVerifiedBackup('u1', key);
    expect(backup.checksum.length).toBeGreaterThan(10);
  });
});

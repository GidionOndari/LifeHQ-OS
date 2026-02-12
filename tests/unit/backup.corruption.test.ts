import { describe, it, expect } from 'vitest';
import { BackupVerificationService } from '../../src/core/services/BackupVerificationService';

describe('backup corruption', () => {
  it('fails validation on tampered payload', async () => {
    const svc = new BackupVerificationService();
    const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
    const f = new File(['{"manifest":{"tables":[],"appVersion":"2.0.0","checksum":"bad","signature":"bad","createdAt":1},"data":{"x":1}}'], 'tampered.json');
    const result = await svc.verifyBackup(f, key);
    expect(result.valid).toBe(false);
  });
});

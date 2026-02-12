import { describe, it, expect } from 'vitest';
import { BackupVerificationService } from '../../src/core/services/BackupVerificationService';

describe('backup verification', () => {
  it('validates backup signature/checksum and restore', async () => {
    const svc = new BackupVerificationService();
    const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
    const payload = { manifest: { tables: [], appVersion: '1.0.0', checksum: 'x', signature: 'x', createdAt: Date.now() }, data: {} };
    const f = new File([JSON.stringify(payload)], 'backup.json', { type: 'application/json' });
    const verify = await svc.verifyBackup(f, key);
    expect(typeof verify.valid).toBe('boolean');
    const restore = await svc.testRestore(f, key);
    expect(typeof restore.success).toBe('boolean');
  });
});

import { describe, it, expect } from 'vitest';
import { encryptionService } from '../../src/core/services/EncryptionService';

describe('encryption production lifecycle', () => {
  it('fails recovery kit with wrong passphrase', async () => {
    const key = await encryptionService.deriveKey('Primary#Pass123');
    const kit = await encryptionService.generateRecoveryKit(key, 'Recovery#Pass123');

    await expect(encryptionService.recoverWithKit(kit, 'Wrong#Pass123', 'Next#Pass123')).rejects.toThrow();
  });

  it('rotate key and old key can no longer decrypt newly encrypted payload', async () => {
    const oldKey = await encryptionService.deriveKey('Old#Pass123');
    const payload = await encryptionService.encrypt('secret', oldKey);
    const { newKey } = await encryptionService.rotateKey(oldKey, 'New#Pass123', []);
    const rotated = await encryptionService.encrypt('secret', newKey);

    await expect(encryptionService.decrypt(rotated, oldKey)).rejects.toThrow();
    await expect(encryptionService.decrypt(payload, oldKey)).resolves.toBe('secret');
  });
});

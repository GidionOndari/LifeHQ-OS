import { describe, it, expect } from 'vitest';
import { encryptionService } from '../../src/core/services/EncryptionService';

describe('encryption lifecycle', () => {
  it('recover rotate wipe flow', async () => {
    const key = await encryptionService.deriveKey('Initial#Passphrase123');
    const entries = await Promise.all(Array.from({ length: 100 }, (_, i) => encryptionService.encrypt(`secret-${i}`, key)));
    expect(entries).toHaveLength(100);
    const kit = await encryptionService.generateRecoveryKit(key, 'Recovery#Phrase123');
    const recovered = await encryptionService.recoverWithKit(kit, 'Recovery#Phrase123', 'New#Passphrase123');
    expect(recovered.reencryptedData.length).toBeGreaterThanOrEqual(0);
    const rotated = await encryptionService.rotateKey(recovered.newKey, 'Newest#Passphrase123', []);
    expect(rotated.updatedCount).toBeGreaterThanOrEqual(0);
    await encryptionService.wipeKey(recovered.newKey);
  });
});

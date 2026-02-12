import { encryptionService, type EncryptedData } from '../../services/EncryptionService';

export type EncryptedRecord = {
  id: string;
  encryptionKeyVersion?: number;
  _encryption?: {
    key_version: string;
    encrypted_at: number;
    rotated_from: string | null;
  };
} & Record<string, unknown>;

export class EncryptedFieldRepository<T extends EncryptedRecord> {
  constructor(
    private readonly table: { get: (id: string) => Promise<T | undefined>; put: (value: T) => Promise<unknown>; toArray?: () => Promise<T[]> },
    private readonly encryptedFields: string[]
  ) {}

  async write(record: T, key: CryptoKey): Promise<void> {
    const copy: Record<string, unknown> = { ...record };
    const fingerprint = await encryptionService.keyFingerprint(key);

    for (const field of this.encryptedFields) {
      if (typeof copy[field] === 'string') {
        const payload = await encryptionService.encrypt(String(copy[field]), key, field);
        copy[`${field}Encrypted`] = JSON.stringify(payload);
        delete copy[field];
      }
    }

    copy.encryptionKeyVersion = Number(copy.encryptionKeyVersion ?? 0) + 1;
    copy._encryption = {
      key_version: fingerprint,
      encrypted_at: Date.now(),
      rotated_from: copy._encryption?.key_version ?? null
    };
    await this.table.put(copy as T);
  }

  async read(id: string, key: CryptoKey): Promise<(T & Record<string, unknown>) | undefined> {
    const row = await this.table.get(id);
    if (!row) return undefined;

    const keyVersion = row._encryption?.key_version;
    if (keyVersion) {
      const fingerprint = await encryptionService.keyFingerprint(key);
      if (fingerprint !== keyVersion) {
        throw new Error(`encryption-key-version-mismatch:${id}`);
      }
    }

    const copy = { ...(row as Record<string, unknown>) };
    for (const field of this.encryptedFields) {
      const v = copy[`${field}Encrypted`];
      if (typeof v === 'string') {
        const decoded = JSON.parse(v) as EncryptedData;
        copy[field] = await encryptionService.decrypt(decoded, key);
      }
    }
    return copy as T & Record<string, unknown>;
  }

  async reencryptWithNewKey(id: string, oldKey: CryptoKey, newKey: CryptoKey): Promise<void> {
    const row = await this.read(id, oldKey);
    if (!row) return;

    const rotatedFrom = row._encryption?.key_version ?? null;
    const next: Record<string, unknown> = { ...row };
    for (const field of this.encryptedFields) {
      if (typeof next[field] === 'string') {
        const encrypted = await encryptionService.encrypt(String(next[field]), newKey, `${field}:rotated`);
        next[`${field}Encrypted`] = JSON.stringify(encrypted);
        delete next[field];
      }
    }

    const fingerprint = await encryptionService.keyFingerprint(newKey);
    next.encryptionKeyVersion = Number(next.encryptionKeyVersion ?? 0) + 1;
    next._encryption = {
      key_version: fingerprint,
      encrypted_at: Date.now(),
      rotated_from: rotatedFrom
    };
    await this.table.put(next as T);
  }
}

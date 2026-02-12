import { db } from '../db/schema';

export interface EncryptedData {
  ciphertext: string;
  iv: string;
  salt: string;
  authTag?: string;
  algorithm: 'AES-GCM';
  iterations: number;
  version: number;
}

export interface EncryptionKeyMetadata {
  id?: number;
  key_fingerprint: string;
  created_at: number;
  last_used: number | null;
  iteration_count: number;
  algorithm: string;
  status: 'active' | 'deprecated' | 'compromised';
}

const enc = new TextEncoder();
const dec = new TextDecoder();
const toB64 = (v: Uint8Array): string => btoa(String.fromCharCode(...v));
const fromB64 = (v: string): Uint8Array => Uint8Array.from(atob(v), (c) => c.charCodeAt(0));

export class EncryptionService {
  async deriveKey(passphrase: string, salt?: Uint8Array, iterations = 600000): Promise<CryptoKey> {
    const realSalt = salt ?? crypto.getRandomValues(new Uint8Array(16));
    const base = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: realSalt, iterations }, base, { name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
    const fingerprint = await this.keyFingerprint(key);
    await this.storeKeyMetadata(fingerprint, iterations);
    return key;
  }

  async keyFingerprint(key: CryptoKey): Promise<string> {
    const raw = new Uint8Array(await crypto.subtle.exportKey('raw', key));
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', raw));
    return toB64(hash);
  }

  async storeKeyMetadata(fingerprint: string, iterations: number): Promise<void> {
    await db.encryptionKeyMetadata.put({ key_fingerprint: fingerprint, created_at: Date.now(), last_used: Date.now(), iteration_count: iterations, algorithm: 'AES-GCM-256', status: 'active' });
  }

  async updateKeyLastUsed(fingerprint: string): Promise<void> {
    const row = await db.encryptionKeyMetadata.where('key_fingerprint').equals(fingerprint).first();
    if (row) await db.encryptionKeyMetadata.update(Number(row.id), { last_used: Date.now() });
  }

  async getActiveKeyFingerprint(): Promise<string | null> {
    const row = await db.encryptionKeyMetadata.where('status').equals('active').last();
    return row ? String(row.key_fingerprint) : null;
  }

  async deprecateKey(fingerprint: string): Promise<void> {
    const row = await db.encryptionKeyMetadata.where('key_fingerprint').equals(fingerprint).first();
    if (row) await db.encryptionKeyMetadata.update(Number(row.id), { status: 'deprecated' });
  }

  async getKeyHistory(): Promise<EncryptionKeyMetadata[]> {
    return (await db.encryptionKeyMetadata.toArray()) as unknown as EncryptionKeyMetadata[];
  }

  async encrypt(data: string, key: CryptoKey, context = 'lifehq'): Promise<EncryptedData> {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const payload = enc.encode(`${context}:${data}`);
    const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, payload);
    await this.updateKeyLastUsed(await this.keyFingerprint(key));
    return { ciphertext: toB64(new Uint8Array(cipher)), iv: toB64(iv), salt: toB64(salt), algorithm: 'AES-GCM', iterations: 600000, version: 3 };
  }

  async decrypt(encrypted: EncryptedData, key: CryptoKey): Promise<string> {
    const fp = await this.keyFingerprint(key);
    const active = await this.getActiveKeyFingerprint();
    if (active && active !== fp) {
      const exists = await db.encryptionKeyMetadata.where('key_fingerprint').equals(fp).first();
      if (!exists) throw new Error('Key fingerprint mismatch');
    }
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(encrypted.iv) }, key, fromB64(encrypted.ciphertext));
    await this.updateKeyLastUsed(fp);
    const text = dec.decode(new Uint8Array(plain));
    return text.includes(':') ? text.slice(text.indexOf(':') + 1) : text;
  }

  async generateRecoveryKit(masterKey: CryptoKey, recoveryPassphrase: string): Promise<EncryptedData> {
    const wrappedMaster = toB64(new Uint8Array(await crypto.subtle.exportKey('raw', masterKey)));
    const payload = JSON.stringify({ wrappedMasterKey: wrappedMaster, entityIds: [] as string[] });
    const recoveryKey = await this.deriveKey(recoveryPassphrase);
    return this.encrypt(payload, recoveryKey, 'recovery-kit');
  }

  async recoverWithKit(recoveryKit: EncryptedData, recoveryPassphrase: string, newPassphrase: string): Promise<{ newKey: CryptoKey; reencryptedData: EncryptedData[] }> {
    const recoveryKey = await this.deriveKey(recoveryPassphrase);
    const payload = JSON.parse(await this.decrypt(recoveryKit, recoveryKey)) as { wrappedMasterKey: string; entityIds: string[] };
    const oldKey = await crypto.subtle.importKey('raw', fromB64(payload.wrappedMasterKey), { name: 'AES-GCM' }, true, ['encrypt', 'decrypt']);
    const newKey = await this.deriveKey(newPassphrase);
    const reencryptedData: EncryptedData[] = [];

    await db.transaction('rw', db.wellnessNotes, db.addictionCheckIns, db.weeklyReviews, db.ideas, db.incomeEntries, async () => {
      const tables = [db.wellnessNotes, db.addictionCheckIns, db.weeklyReviews, db.ideas, db.incomeEntries];
      for (const table of tables) {
        const rows = await table.toArray();
        for (const row of rows) {
          if (typeof row.encryptedContent !== 'string') continue;
          if (payload.entityIds.length && !payload.entityIds.includes(String(row.id))) continue;
          const current = JSON.parse(String(row.encryptedContent)) as EncryptedData;
          const clear = await this.decrypt(current, oldKey);
          const next = await this.encrypt(clear, newKey, 'recovered');
          await table.update(String(row.id), { encryptedContent: JSON.stringify(next), encryptionKeyVersion: Number(row.encryptionKeyVersion ?? 0) + 1 });
          reencryptedData.push(next);
        }
      }
    });

    await this.wipeKey(oldKey);
    return { newKey, reencryptedData };
  }

  async rotateKey(oldKey: CryptoKey, newPassphrase: string, entityIds: string[]): Promise<{ newKey: CryptoKey; updatedCount: number }> {
    const newKey = await this.deriveKey(newPassphrase);
    let updatedCount = 0;
    await db.transaction('rw', db.wellnessNotes, db.addictionCheckIns, db.weeklyReviews, db.ideas, db.incomeEntries, async () => {
      const tables = [db.wellnessNotes, db.addictionCheckIns, db.weeklyReviews, db.ideas, db.incomeEntries];
      for (const table of tables) {
        const rows = await table.toArray();
        for (const row of rows) {
          if (entityIds.length && !entityIds.includes(String(row.id))) continue;
          if (typeof row.encryptedContent !== 'string') continue;
          const current = JSON.parse(String(row.encryptedContent)) as EncryptedData;
          const clear = await this.decrypt(current, oldKey);
          const next = await this.encrypt(clear, newKey, 'rotated');
          await table.update(String(row.id), { encryptedContent: JSON.stringify(next), encryptionKeyVersion: Number(row.encryptionKeyVersion ?? 0) + 1 });
          updatedCount += 1;
        }
      }
    });
    await this.deprecateKey(await this.keyFingerprint(oldKey));
    await this.wipeKey(oldKey);
    return { newKey, updatedCount };
  }

  async verifyKey(key: CryptoKey, fingerprint: string): Promise<boolean> {
    return (await this.keyFingerprint(key)) === fingerprint;
  }

  async wipeKey(key: CryptoKey): Promise<void> {
    const raw = new Uint8Array(await crypto.subtle.exportKey('raw', key));
    raw.set(crypto.getRandomValues(new Uint8Array(raw.length)));
    raw.fill(0);
    if (typeof globalThis.gc === 'function') globalThis.gc();
  }
}

export const encryptionService = new EncryptionService();

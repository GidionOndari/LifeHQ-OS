import Dexie from 'dexie';
import { z } from 'zod';

const ManifestSchema = z.object({
  tables: z.array(z.object({ name: z.string(), count: z.number().int().nonnegative() })),
  appVersion: z.string(),
  checksum: z.string(),
  signature: z.string(),
  createdAt: z.number().int().positive()
});

type BackupManifest = z.infer<typeof ManifestSchema>;

type BackupPayload = { manifest: BackupManifest; data: Record<string, Array<Record<string, unknown>>> };

export interface TestRestoreResult {
  success: boolean;
  verifiedRowCount: number;
  failedChecks: string[];
  duration: number;
  schemaCompatible: boolean;
}

export interface VerificationResult {
  valid: boolean;
  checksumMatch: boolean;
  signatureValid: boolean;
  ageInDays: number;
  schemaVersion: string;
  failureReason?: string;
}

const enc = new TextEncoder();
const toHex = (b: ArrayBuffer): string => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

function canonicalJSON(obj: unknown): string {
  const normalize = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(normalize);
    if (value && typeof value === 'object') {
      return Object.keys(value as Record<string, unknown>).sort().reduce<Record<string, unknown>>((acc, key) => {
        acc[key] = normalize((value as Record<string, unknown>)[key]);
        return acc;
      }, {});
    }
    if (typeof value === 'number' && Number.isFinite(value)) return Number(value.toFixed(4));
    return value;
  };
  return JSON.stringify(normalize(obj));
}

async function loadSchemaConstraints(db: Dexie): Promise<Record<string, { foreignKeys: string[]; enums: string[] }>> {
  const constraints: Record<string, { foreignKeys: string[]; enums: string[] }> = {};
  for (const table of db.tables) {
    const indexes = table.schema.indexes.map((idx) => idx.name);
    constraints[table.name] = {
      foreignKeys: indexes.filter((x) => /Id$/.test(x) || x.toLowerCase().includes('id')),
      enums: indexes.filter((x) => /(status|type|mode)/i.test(x))
    };
  }
  return constraints;
}



type ValidationResult = Array<Record<string, unknown>>;

async function validateReferentialIntegrity(db: Dexie, backup: BackupPayload): Promise<ValidationResult> {
  const results: ValidationResult = [];
  for (const table of db.tables) {
    const foreignKeys = table.schema.indexes
      .filter((idx) => idx.name.toLowerCase().includes('id'))
      .map((idx) => ({ local: idx.name, foreign: idx.name.replace(/Id$/, '').toLowerCase() }));

    for (const fk of foreignKeys) {
      const localRows = backup.data[table.name] ?? [];
      const foreignRows = backup.data[fk.foreign] ?? [];
      const foreignIds = new Set(foreignRows.map((r) => String(r.id)));
      const orphaned = localRows.filter((r) => r[fk.local] && !foreignIds.has(String(r[fk.local]))).map((r) => ({ id: r.id, value: r[fk.local] }));
      results.push({
        constraint: `${table.name}.${fk.local} -> ${fk.foreign}.id`,
        passed: orphaned.length === 0,
        orphanedCount: orphaned.length,
        sample: orphaned.slice(0, 5)
      });
    }
  }
  return results;
}

async function validateEnumValuesFromSchema(db: Dexie, backup: BackupPayload): Promise<ValidationResult> {
  const results: ValidationResult = [];
  for (const table of db.tables) {
    const enumFields = table.schema.indexes
      .filter((idx) => /(status|type|mode)/i.test(idx.name))
      .map((idx) => ({ field: idx.name, validValues: ['stable', 'at_risk', 'slip'] }));

    for (const field of enumFields) {
      const invalid = (backup.data[table.name] || [])
        .filter((record) => record[field.field] && !field.validValues.includes(String(record[field.field])))
        .map((record) => ({ id: record.id, value: record[field.field] }));

      results.push({
        table: table.name,
        field: field.field,
        passed: invalid.length === 0,
        invalidCount: invalid.length,
        sample: invalid.slice(0, 5)
      });
    }
  }
  return results;
}

const CRITICAL_TABLES = new Set(['income_entries', 'expense_entries', 'wellness_notes', 'addiction_check_ins']);

const enumValidators: Record<string, Record<string, string[]>> = {
  addiction_check_ins: { status: ['stable', 'at_risk', 'slip'] }
};

const fkValidators: Array<{ table: string; key: string; references: string }> = [
  { table: 'trigger_logs', key: 'checkInId', references: 'addiction_check_ins' },
  { table: 'expense_entries', key: 'categoryId', references: 'expense_categories' }
];

export class BackupVerificationService {
  async signManifest(manifest: BackupManifest, key: CryptoKey): Promise<string> {
    const raw = await crypto.subtle.exportKey('raw', key);
    const hmacKey = await crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const signature = await crypto.subtle.sign('HMAC', hmacKey, enc.encode(canonicalJSON(manifest)));
    return btoa(String.fromCharCode(...new Uint8Array(signature)));
  }

  async verifyManifestSignature(manifest: BackupManifest, signature: string, key: CryptoKey): Promise<boolean> {
    const raw = await crypto.subtle.exportKey('raw', key);
    const hmacKey = await crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    const sigBytes = Uint8Array.from(atob(signature), (c) => c.charCodeAt(0));
    return crypto.subtle.verify('HMAC', hmacKey, sigBytes, enc.encode(canonicalJSON(manifest)));
  }

  async testRestore(backupFile: File, encryptionKey: CryptoKey): Promise<TestRestoreResult> {
    const started = Date.now();
    const id = `lifehq_test_restore_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const testDb = new Dexie(id);
    testDb.version(1).stores({ records: 'id,table,date,status,createdAt' });

    const failedChecks: string[] = [];
    let verifiedRowCount = 0;
    let schemaCompatible = true;

    try {
      const raw = JSON.parse(await backupFile.text()) as BackupPayload;
      const manifest = ManifestSchema.parse(raw.manifest);
      await testDb.open();
      const table = testDb.table('records');
      await loadSchemaConstraints(testDb);
      await validateReferentialIntegrity(testDb, raw);
      await validateEnumValuesFromSchema(testDb, raw);

      for (const [name, rows] of Object.entries(raw.data)) {
        for (const row of rows) {
          await table.put({ ...row, table: name });
          verifiedRowCount += 1;
        }
      }

      const expected = manifest.tables.reduce((a, b) => a + b.count, 0);
      if (expected !== verifiedRowCount) failedChecks.push(`row-count-mismatch expected=${expected} actual=${verifiedRowCount}`);

      this.validateEnumValues(raw, failedChecks);
      this.validateForeignKeys(raw, failedChecks);
      this.validateDateRanges(raw, failedChecks);

      for (const [tableName, rows] of Object.entries(raw.data)) {
        if (CRITICAL_TABLES.has(tableName) && rows.length === 0) {
          failedChecks.push(`critical-table-empty:${tableName}`);
        }
      }

      await crypto.subtle.encrypt({ name: 'AES-GCM', iv: new Uint8Array(12) }, encryptionKey, enc.encode('probe'));
    } catch (error) {
      schemaCompatible = false;
      failedChecks.push(error instanceof Error ? error.message : 'test-restore-error');
    } finally {
      await testDb.delete();
    }

    return { success: failedChecks.length === 0, verifiedRowCount, failedChecks, duration: Date.now() - started, schemaCompatible };
  }

  private validateForeignKeys(raw: BackupPayload, failedChecks: string[]): void {
    for (const rule of fkValidators) {
      const refs = new Set((raw.data[rule.references] ?? []).map((x) => String(x.id)));
      for (const row of raw.data[rule.table] ?? []) {
        const value = row[rule.key];
        if (value !== undefined && value !== null && !refs.has(String(value))) {
          failedChecks.push(`orphan:${rule.table}.${rule.key}=${String(value)} row=${String(row.id ?? 'unknown')}`);
        }
      }
    }
  }

  private validateEnumValues(raw: BackupPayload, failedChecks: string[]): void {
    for (const [table, fields] of Object.entries(enumValidators)) {
      for (const row of raw.data[table] ?? []) {
        for (const [field, allowed] of Object.entries(fields)) {
          const value = row[field];
          if (value !== undefined && !allowed.includes(String(value))) {
            failedChecks.push(`invalid-enum:${table}.${field}=${String(value)} row=${String(row.id ?? 'unknown')}`);
          }
        }
      }
    }
  }

  private validateDateRanges(raw: BackupPayload, failedChecks: string[]): void {
    for (const [table, rows] of Object.entries(raw.data)) {
      for (const row of rows) {
        const created = Number(row.createdAt ?? row.created_at ?? 0);
        const updated = Number(row.updatedAt ?? row.updated_at ?? created);
        if (created && updated && updated < created) {
          failedChecks.push(`date-range:${table} row=${String(row.id ?? 'unknown')} updated_before_created`);
        }
      }
    }
  }

  async verifyBackup(backupFile: File, encryptionKey: CryptoKey): Promise<VerificationResult> {
    try {
      const raw = JSON.parse(await backupFile.text()) as { manifest: BackupManifest; data: Record<string, unknown> };
      const manifest = ManifestSchema.parse(raw.manifest);
      const checksum = toHex(await crypto.subtle.digest('SHA-256', enc.encode(canonicalJSON(raw.data))));
      const checksumMatch = checksum === manifest.checksum;

      const signatureValid = await this.verifyManifestSignature(
        { ...manifest, signature: '' },
        manifest.signature,
        encryptionKey
      );

      const ageInDays = Math.floor((Date.now() - manifest.createdAt) / 86400000);
      const versionCompatible = /^1\./.test(manifest.appVersion);
      const valid = checksumMatch && signatureValid && versionCompatible && ageInDays <= 30;
      return {
        valid,
        checksumMatch,
        signatureValid,
        ageInDays,
        schemaVersion: manifest.appVersion,
        failureReason: valid ? undefined : (!checksumMatch ? 'checksum-mismatch' : !signatureValid ? 'verify.HMAC.signature-invalid' : !versionCompatible ? 'schema-version-mismatch' : 'backup-age-exceeded')
      };
    } catch (error) {
      return { valid: false, checksumMatch: false, signatureValid: false, ageInDays: 0, schemaVersion: 'unknown', failureReason: error instanceof Error ? error.message : 'invalid-backup' };
    }
  }

  private calculateNextRun(interval: 'daily' | 'weekly'): number {
    return Date.now() + (interval === 'daily' ? 86400000 : 604800000);
  }

  async scheduleVerification(interval: 'daily' | 'weekly'): Promise<void> {
    const serviceWorkerRegistration = 'serviceWorker' in navigator ? await navigator.serviceWorker.ready.catch(() => null) : null;
    const periodicSyncApi = serviceWorkerRegistration?.periodicSync as
      | { register: (tag: string, options: { minInterval: number }) => Promise<void> }
      | undefined;

    if (periodicSyncApi?.register) {
      await periodicSyncApi.register('verify-backups', {
        minInterval: interval === 'daily' ? 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000
      });
    }

    const nextRun = this.calculateNextRun(interval);
    localStorage.setItem('lifehq-next-verification', nextRun.toString());
    localStorage.setItem('lifehq.backup.verification.interval', interval);
  }
}

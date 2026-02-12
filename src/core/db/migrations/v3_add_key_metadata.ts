import type Dexie from 'dexie';

export async function migrate(db: Dexie): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    const table = db.table('encryptionKeyMetadata');
    const existing = await table.count();
    if (existing === 0) {
      await table.add({
        key_fingerprint: 'seed',
        created_at: Date.now(),
        last_used: null,
        iteration_count: 600000,
        algorithm: 'AES-GCM-256',
        status: 'deprecated'
      });
    }
  });
}

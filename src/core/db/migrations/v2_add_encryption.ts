import type Dexie from 'dexie';

export async function migrate(db: Dexie): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(
      db.tables.map(async (table) => {
        const rows = await table.toArray();
        for (const row of rows) {
          if (typeof row === 'object' && row !== null) {
            const next = { ...row } as Record<string, unknown>;
            if ('content' in next && typeof next.content === 'string') next.encryptedContent = null;
            if ('notes' in next && typeof next.notes === 'string') next.encryptedNotes = null;
            await table.put(next);
          }
        }
      })
    );
  });
}

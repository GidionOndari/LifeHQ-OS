export interface BackupDiffResult {
  added: Array<{ table: string; id: string }>;
  deleted: Array<{ table: string; id: string }>;
  modified: Array<{ table: string; id: string; changes: Array<{ field: string; current: unknown; backup: unknown }> }>;
}

export class BackupDiffService {
  compare(current: Record<string, Array<Record<string, unknown>>>, backup: Record<string, Array<Record<string, unknown>>>): BackupDiffResult {
    const added: BackupDiffResult['added'] = [];
    const deleted: BackupDiffResult['deleted'] = [];
    const modified: BackupDiffResult['modified'] = [];

    const tables = new Set([...Object.keys(current), ...Object.keys(backup)]);
    for (const table of tables) {
      const c = new Map((current[table] ?? []).map((r) => [String(r.id), r]));
      const b = new Map((backup[table] ?? []).map((r) => [String(r.id), r]));

      for (const [id, row] of c) {
        if (!b.has(id)) {
          added.push({ table, id });
          continue;
        }
        const other = b.get(id)!;
        const keys = new Set([...Object.keys(row), ...Object.keys(other)]);
        const changes = [...keys]
          .filter((k) => JSON.stringify(row[k]) !== JSON.stringify(other[k]))
          .map((field) => ({ field, current: row[field], backup: other[field] }));
        if (changes.length) modified.push({ table, id, changes });
      }

      for (const [id] of b) if (!c.has(id)) deleted.push({ table, id });
    }

    return { added, deleted, modified };
  }
}

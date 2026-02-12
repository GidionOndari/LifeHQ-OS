import { describe, it, expect } from 'vitest';
import { SyncService } from '../../src/core/services/SyncService';

describe('sync conflicts comprehensive', () => {
  it('device edit/delete conflict resolves deterministically', () => {
    const s = new SyncService();
    const local = { id: '1', entityType: 'habit', _syncVersion: 10, _sync: { deleted: true } };
    const remote = { id: '1', entityType: 'habit', _syncVersion: 9, _sync: { deleted: false } };
    expect(s.resolveConflict(local as never, remote as never)).toEqual(remote);
  });
});

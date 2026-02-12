import { describe, expect, it } from 'vitest';
import { SyncService } from '../../src/core/services/SyncService';

describe('sync conflicts', () => {
  it('last write wins via vector/version metadata', () => {
    const service = new SyncService();
    const local = { id: '1', updatedAt: 20, _syncVersion: 2 };
    const remote = { id: '1', updatedAt: 10, _syncVersion: 1 };
    expect(service.resolveConflict(local, remote)).toEqual(local);
  });

  it('delete/update conflict can preserve delete precedence externally', () => {
    const service = new SyncService();
    const local = { id: '1', deleted: true, _syncVersion: 5 };
    const remote = { id: '1', value: 'changed', _syncVersion: 4 };
    expect(service.resolveConflict(local, remote)).toEqual(local);
  });
});

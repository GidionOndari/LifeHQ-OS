import { describe, it, expect } from 'vitest';
import { SyncService } from '../../src/core/services/SyncService';

describe('sync deterministic', () => {
  it('deterministic resolution across multiple devices', () => {
    const s = new SyncService();
    const a = { id: '1', entityType: 'habit', _syncVersion: 3, updatedAt: 3, _sync: { deleted: false } };
    const b = { id: '1', entityType: 'habit', _syncVersion: 2, updatedAt: 2, _sync: { deleted: false } };
    expect(s.resolveConflict(a, b)).toEqual(a);
  });
});

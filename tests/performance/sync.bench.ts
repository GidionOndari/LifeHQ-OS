import { describe, it, expect } from 'vitest';
import { performance } from 'node:perf_hooks';
import { SyncService } from '../../src/core/services/SyncService';

describe('sync perf', () => {
  it('conflict resolution under 10ms each', () => {
    const s = new SyncService();
    const start = performance.now();
    for (let i = 0; i < 1000; i += 1) {
      s.resolveConflict({ id: String(i), entityType: 'habit', _syncVersion: i } as never, { id: String(i), entityType: 'habit', _syncVersion: i - 1 } as never);
    }
    const each = (performance.now() - start) / 1000;
    expect(each).toBeLessThan(10);
  });
});

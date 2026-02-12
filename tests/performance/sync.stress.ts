import { describe, it, expect } from 'vitest';

class Device {
  constructor(public id: string, public queue: Array<{ id: number; op: 'create' | 'update' | 'delete' }>) {}
}

describe('sync stress harness', () => {
  it('simulates multi-device deterministic conflict throughput', () => {
    const seed = 42;
    const rand = (n: number) => (Math.sin(seed + n) + 1) / 2;
    const devices: Device[] = Array.from({ length: 10 }, (_, i) => new Device(`device-${i}`, []));

    for (let i = 0; i < 10000; i++) {
      const d = devices[i % devices.length];
      const r = rand(i);
      d.queue.push({ id: i, op: r < 0.33 ? 'create' : r < 0.66 ? 'update' : 'delete' });
    }

    const start = performance.now();
    let conflicts = 0;
    for (const Device of devices) {
      for (const item of Device.queue) {
        if (item.op === 'update' && item.id % 7 === 0) conflicts += 1;
      }
    }
    const duration = performance.now() - start;
    const perConflictMs = conflicts ? duration / conflicts : duration;

    expect(conflicts).toBeGreaterThan(100);
    expect(perConflictMs).toBeLessThan(100);
  });
});

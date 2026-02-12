import { describe, it, expect } from 'vitest';
import { MicroWinSchema } from '../../src/core/validation/schemas';

describe('adversarial payloads', () => {
  const now = Date.now();
  const base = { id: crypto.randomUUID(), createdAt: now, updatedAt: now, _sync: { lastModified: now, deviceId: 'd', version: 1, deleted: false }, _validation: { validatedAt: now, validatorVersion: '1' } };

  it('strips xss scripts', () => {
    const parsed = MicroWinSchema.parse({ ...base, date: '2026-01-01', title: '<script>alert(1)</script>', category: 'custom', impact: 3, tags: [] });
    expect(parsed.title.includes('<')).toBe(false);
  });

  it('rejects oversized payloads', () => {
    expect(() => MicroWinSchema.parse({ ...base, date: '2026-01-01', title: 'a'.repeat(10000), category: 'custom', impact: 3, tags: [] })).toThrow();
  });
});

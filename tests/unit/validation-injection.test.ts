import { describe, expect, it } from 'vitest';
import { MicroWinSchema, MoodLogSchema } from '../../src/core/validation/schemas';

describe('validation injection', () => {
  const now = Date.now();
  const base = { id: crypto.randomUUID(), createdAt: now, updatedAt: now, _sync: { lastModified: now, deviceId: 'd', version: 1, deleted: false }, _validation: { validatedAt: now, validatorVersion: '1' } };

  it('sanitizes script tags in strings', () => {
    const parsed = MicroWinSchema.parse({ ...base, date: '2026-01-01', title: '<script>alert(1)</script>', category: 'custom', impact: 3, tags: [] });
    expect(parsed.title.includes('<')).toBe(false);
  });

  it('rejects invalid mood bounds', () => {
    expect(() => MoodLogSchema.parse({ ...base, date: '2026-01-01', timestamp: now, moodScore: 11, moodTags: ['calm'] })).toThrow();
  });
});

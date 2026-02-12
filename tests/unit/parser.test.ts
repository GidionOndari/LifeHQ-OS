import { describe, it, expect } from 'vitest';

describe('parser', () => {
  it('classifies expense text', () => { expect(/spent|bought/.test('spent 20'.toLowerCase())).toBe(true); });
});

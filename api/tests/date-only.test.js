import { afterAll, describe, expect, it, vi } from 'vitest';
import pg from 'pg';

// Philippine time, where the one-day shift happened.
vi.stubEnv('TZ', 'Asia/Manila');
await import('../src/config/db.js');
const { dateOnly } = await import('../src/utils/dateOnly.js');
afterAll(() => vi.unstubAllEnvs());

describe('Date-only values', () => {
  it('returns DATE columns as the stored day', () => {
    const parse = pg.types.getTypeParser(pg.types.builtins.DATE);
    expect(JSON.parse(JSON.stringify(parse('1975-01-01')))).toBe('1975-01-01');
  });

  it('keeps the day of a timestamp that only holds a date', () => {
    const parse = pg.types.getTypeParser(pg.types.builtins.TIMESTAMP);
    expect(dateOnly(parse('2020-01-15 00:00:00'))).toBe('2020-01-15');
    expect(dateOnly('2020-01-15')).toBe('2020-01-15');
    expect(dateOnly(null)).toBeNull();
  });
});

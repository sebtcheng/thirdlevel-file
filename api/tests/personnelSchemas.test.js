import { describe, it, expect } from 'vitest';
import { personnelNamesSchema } from '../src/features/officials-registry/personnelSchemas.js';

describe('personnel registry name validation', () => {
  it('accepts names with the usual punctuation and accents', () => {
    const r = personnelNamesSchema.safeParse({ first_name: 'MARIA', middle_name: 'PEÑA', last_name: "O'BRIEN-SANTOS" });
    expect(r.success).toBe(true);
  });

  it('rejects digits and special characters', () => {
    expect(personnelNamesSchema.safeParse({ first_name: 'MARIA1', last_name: 'SANTOS' }).success).toBe(false);
    expect(personnelNamesSchema.safeParse({ first_name: 'MARIA', last_name: 'SANTOS!' }).success).toBe(false);
    const r = personnelNamesSchema.safeParse({ first_name: 'MARIA', middle_name: 'SANTOS#', last_name: 'CRUZ' });
    expect(r.success).toBe(false);
    expect(r.error.issues[0].message).toMatch(/letters, spaces, hyphens, apostrophes or periods only/);
  });
});

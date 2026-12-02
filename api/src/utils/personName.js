import { z } from 'zod/v4';

// Person names accept letters in any script, spaces and the punctuation real names use
// (hyphen, apostrophe, period). Digits and any other symbol are rejected.
const PERSON_NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M}\s.'’-]*$/u;

// Empty values pass so optional name fields stay optional; null/undefined are treated as empty.
export const isValidPersonName = (value) => {
  const text = String(value ?? '').trim();
  return text === '' || PERSON_NAME_PATTERN.test(text);
};

export const personNameMessage = (label) =>
  `${label} must contain letters, spaces, hyphens, apostrophes or periods only.`;

// Zod schema for one name field. Chain .nullish()/.optional() where the field is not required.
export const personNameSchema = (label) =>
  z.string({ error: personNameMessage(label) })
    .refine(isValidPersonName, { error: personNameMessage(label) });

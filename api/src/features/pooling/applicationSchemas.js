import { z } from 'zod/v4';
import { applicationInsertSchema } from '../../db/zod.js';
import { isValidPersonName, personNameMessage } from '../../utils/personName.js';

const upperCase = (label) => z.string()
  .refine((v) => v === v.toUpperCase(), { error: `${label} must be in ALL CAPS` })
  .refine(isValidPersonName, { error: personNameMessage(label) });

// Names on the application record (drizzle-zod insert schema, tightened to ALL CAPS).
export const applicationNamesSchema = applicationInsertSchema
  .pick({ firstName: true, lastName: true })
  .extend({
    firstName: upperCase('First name').nullish(),
    lastName: upperCase('Last name').nullish(),
  });

// Names inside questionnaire_responses.personal_employment (the form's Surname / First / Middle name).
export const personalEmploymentNamesSchema = z.object({
  surname: upperCase('Surname').nullish(),
  first_name: upperCase('First name').nullish(),
  middle_name: upperCase('Middle name').nullish(),
}).loose();

export const ALLOWED_POSITIONS = ['RD', 'ARD', 'SDS', 'ASDS'];

// Core POST /api/pooling/applications payload (error messages keep the wording the API already returned).
export const submitApplicationSchema = z.object({
  applied_position: z.preprocess(
    (v) => String(v ?? '').trim().toUpperCase(),
    z.enum(ALLOWED_POSITIONS, { error: `Invalid applied position. Allowed positions are strictly: ${ALLOWED_POSITIONS.join(', ')}.` })
  ),
  target_region: z.preprocess((v) => String(v ?? '').trim(), z.string().min(1, 'Target region is required.')),
  questionnaire_responses: z
    .record(z.string(), z.unknown(), { error: 'Questionnaire responses are required.' })
    .refine((o) => Object.keys(o).length > 0, 'Questionnaire responses are required.'),
  document_attachments: z
    .array(z.unknown(), { error: 'Document attachments are required. Please upload required supporting documents.' })
    .min(1, 'Document attachments are required. Please upload required supporting documents.'),
}).loose();

// Date of birth (YYYY-MM-DD) is required and cannot be in the future.
export function validateBirthDate(body) {
  const value = body?.questionnaire_responses?.personal_employment?.date_of_birth;
  if (!value) return { ok: false, error: 'Date of birth is required.' };
  if (!z.iso.date().safeParse(value).success) return { ok: false, error: 'Date of birth must be a valid date.' };
  if (Date.parse(value) > Date.now()) return { ok: false, error: 'Date of birth cannot be in the future.' };
  return { ok: true };
}

const STATUTORY_KEYS = ['pending_admin_case', 'guilty_admin_details', 'criminally_charged_details', 'convicted_crime_details'];

// A "Yes" to any statutory disclosure must come with at least one uploaded case document.
export function validateCaseDocuments(body) {
  const answers = body?.questionnaire_responses?.statutory_declarations;
  const hasYes = STATUTORY_KEYS.some((key) => String(answers?.[key] ?? '').trim().toLowerCase() === 'yes');
  if (!hasYes) return { ok: true };

  const attachments = Array.isArray(body?.document_attachments) ? body.document_attachments : [];
  if (attachments.some((doc) => doc?.doc_type === 'case_documents' && doc.binary_id)) return { ok: true };
  return {
    ok: false,
    error: 'You answered "Yes" to a statutory disclosure. Please upload the Executive Summary of Pending Case/s, Copies of Complaints, Counter-Affidavits, and Other Supporting Documents.'
  };
}

// Returns { ok: true } or { ok: false, error } for a submit-application body.
export function validateUpperCaseNames(body) {
  const top = applicationNamesSchema.safeParse({ firstName: body?.first_name, lastName: body?.last_name });
  if (!top.success) return { ok: false, error: top.error.issues[0].message };

  const personal = body?.questionnaire_responses?.personal_employment;
  if (personal !== undefined) {
    const pe = personalEmploymentNamesSchema.safeParse(personal);
    if (!pe.success) return { ok: false, error: pe.error.issues[0].message };
  }
  return { ok: true };
}

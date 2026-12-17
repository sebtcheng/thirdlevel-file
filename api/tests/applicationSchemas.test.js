import { describe, it, expect } from 'vitest';
import { validateUpperCaseNames, validateCaseDocuments, validateBirthDate } from '../src/features/pooling/applicationSchemas.js';

describe('case documents for statutory disclosures', () => {
  const keys = ['pending_admin_case', 'guilty_admin_details', 'criminally_charged_details', 'convicted_crime_details'];
  const body = (answers, docs = []) => ({
    questionnaire_responses: { statutory_declarations: answers },
    document_attachments: docs,
  });

  it('does not ask for documents when every answer is No or the section is absent', () => {
    expect(validateCaseDocuments(body(Object.fromEntries(keys.map((k) => [k, 'No'])))).ok).toBe(true);
    expect(validateCaseDocuments({ questionnaire_responses: {} }).ok).toBe(true);
  });

  it('requires a stored case document when any answer is Yes', () => {
    for (const key of keys) {
      expect(validateCaseDocuments(body({ [key]: 'Yes' }, [{ doc_type: 'pds', binary_id: 'x' }])).ok).toBe(false);
      expect(validateCaseDocuments(body({ [key]: 'Yes' }, [{ doc_type: 'case_documents' }])).ok).toBe(false);
      expect(validateCaseDocuments(body({ [key]: 'Yes' }, [{ doc_type: 'case_documents', binary_id: 'x' }])).ok).toBe(true);
    }
  });
});

describe('date of birth', () => {
  const check = (date_of_birth) => validateBirthDate({ questionnaire_responses: { personal_employment: { date_of_birth } } });

  it('accepts a real past date', () => {
    expect(check('1975-03-12').ok).toBe(true);
  });

  it('rejects a missing, invalid or future date', () => {
    expect(validateBirthDate({ questionnaire_responses: {} }).error).toMatch(/required/);
    expect(check('').error).toMatch(/required/);
    expect(check('1975-02-30').error).toMatch(/valid date/);
    expect(check('12/03/1975').error).toMatch(/valid date/);
    expect(check('2999-01-01').error).toMatch(/future/);
  });
});

describe('application ALL CAPS name validation', () => {
  it('accepts upper-case names', () => {
    const body = {
      first_name: 'JUAN', last_name: 'DELA CRUZ',
      questionnaire_responses: { personal_employment: { surname: 'DELA CRUZ', first_name: 'JUAN', middle_name: 'SANTOS' } },
    };
    expect(validateUpperCaseNames(body).ok).toBe(true);
  });

  it('accepts a missing middle name', () => {
    expect(validateUpperCaseNames({ questionnaire_responses: { personal_employment: { surname: 'CHENG', first_name: 'SE' } } }).ok).toBe(true);
  });

  it('rejects lower or mixed-case names at the top level and in personal_employment', () => {
    expect(validateUpperCaseNames({ first_name: 'Juan', last_name: 'DELA CRUZ' }).ok).toBe(false);
    const r = validateUpperCaseNames({ questionnaire_responses: { personal_employment: { surname: 'Dela Cruz' } } });
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/ALL CAPS/);
  });

  it('rejects digits and symbols in names', () => {
    expect(validateUpperCaseNames({ first_name: 'JUAN2', last_name: 'DELA CRUZ' }).ok).toBe(false);
    expect(validateUpperCaseNames({ first_name: 'JUAN', last_name: 'DELA CRUZ@' }).ok).toBe(false);
    const r = validateUpperCaseNames({
      questionnaire_responses: { personal_employment: { surname: 'DELA CRUZ', first_name: 'JUAN', middle_name: 'SANTOS#' } },
    });
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/letters, spaces, hyphens, apostrophes or periods only/);
  });

  it('accepts the punctuation, accents and blank middle names real names use', () => {
    const body = {
      first_name: 'MA. THERESA',
      last_name: "O'BRIEN-SANTOS",
      questionnaire_responses: { personal_employment: { surname: 'PEÑA', first_name: 'JOSE MARIA', middle_name: '' } },
    };
    expect(validateUpperCaseNames(body).ok).toBe(true);
  });
});

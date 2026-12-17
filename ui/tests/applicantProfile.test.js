import { describe, it, expect } from 'vitest';
import {
  buildInitialProfile, buildProfileHeader, formatBirthDateAndAge, formatDuration,
  headerSignature, toDateInput, toProfileDocument, validateProfile
} from '../src/components/all-vacancies/applicantProfile.js';

const personalData = {
  surname: 'DELA CRUZ', first_name: 'JUAN', middle_name: 'REYES', contact_number: '09171234567',
  date_of_birth: '1975-03-15', current_position: 'Chief Education Supervisor', plantilla_office: 'Manila'
};
const form = {
  user: { email: 'juan@example.com' },
  personalData,
  designationData: { is_assigned_third_level: 'No', current_designation_preset: 'N/A' },
  eligibilityData: { is_let_passer: true, is_emt_passer: false, ces_eligibility_stage: 'None' }
};
const header = buildProfileHeader({ appliedPosition: 'SDS', personalData });
const complete = () => ({
  ...buildInitialProfile({ ...form, timon: null }),
  college: [{ course: 'BSED', school: 'PNU', year: '1996', honors: '' }],
  experience_na: true,
  ratings: [{ period: '2025 (OPCRF)', rating: '4.5' }]
});

describe('applicant profile', () => {
  it('formats dates, age and length of service', () => {
    expect(toDateInput('1975-03-14T16:00:00.000Z')).toBe('1975-03-15');
    expect(formatBirthDateAndAge('1975-03-15', '2026-03-14')).toBe('March 15, 1975, 50 years old');
    expect(formatBirthDateAndAge('1975-03-15', '2026-03-15')).toBe('March 15, 1975, 51 years old');
    expect(formatDuration('2020-01-01', '2020-12-31')).toBe('1 year');
    expect(formatDuration('2023-01-01', '2024-02-29')).toBe('1 year, 2 mos');
    expect(formatDuration('2024-01-01', '2023-01-01')).toBe('');
  });

  it('pre-fills from the form alone and reports only what is missing', () => {
    const profile = buildInitialProfile({ ...form, timon: null });
    expect(profile).toMatchObject({ email: 'juan@example.com', current_position: 'Chief Education Supervisor, Manila', current_designation: 'N/A' });
    expect(profile.eligibility).toEqual([{ title: 'Licensure Examination for Teachers (LET)', date: '', rating: '' }]);
    expect(validateProfile(profile, header).map(e => e.id)).toEqual([
      'profile-college-0-course', 'profile-college-0-school', 'profile-college-0-year',
      'profile-experience-0-position', 'profile-experience-0-office', 'profile-experience-0-start', 'profile-experience-0-end',
      'profile-ratings-0-period', 'profile-ratings-0-rating'
    ]);
    expect(validateProfile(complete(), header)).toEqual([]);
  });

  it('adds TIMON profile records without repeating eligibilities, and says how many were left out', () => {
    const profile = buildInitialProfile({
      ...form,
      timon: {
        education_records: [{ level: 'Master', degree: 'MAED', institution: 'UP', year_graduated: 2005 }, { level: 'Bachelor', degree: 'BSED', institution: 'PNU', year_graduated: 1996 }],
        eligibility_records: [{ eligibility_type: 'LET', conferment_date: '1997-01-01', rating: '85' }, { eligibility_type: 'CSC PROFESSIONAL' }],
        position_history: [{ position_name: 'PRINCIPAL', office: 'MANILA', inclusive_date_start: '2015-01-01', inclusive_date_end: null }],
        training_records: Array.from({ length: 12 }, (_, i) => ({ training_name: `T${i}`, inclusive_date_start: '2020-01-01', inclusive_date_end: '2020-01-02' })),
        cespes_1_rating: '4.8', cespes_rating_1_period: '2025'
      }
    });
    expect(profile.college[0].course).toBe('BSED');
    expect(profile.graduate[0].course).toBe('MAED');
    expect(profile.eligibility).toEqual([
      { title: 'Licensure Examination for Teachers (LET)', date: '1997-01-01', rating: '85' },
      { title: 'CSC PROFESSIONAL', date: '', rating: '' }
    ]);
    expect(profile.experience[0]).toMatchObject({ position: 'PRINCIPAL', present: true });
    expect(profile.trainings).toHaveLength(10);
    expect(profile.omitted.trainings).toBe(2);
    expect(profile.ratings).toEqual([{ period: '2025 (CESPES)', rating: '4.8' }]);
  });

  it('writes N/A for empty sections and rejects dates that run backwards', () => {
    const content = toProfileDocument(complete(), header);
    expect(content.position).toBe('Schools Division Superintendent (SDS)');
    expect(content.assignment).toBe('Chief Education Supervisor, Manila');
    expect(content.experience).toEqual([['N/A', '', '', '']]);
    expect(content.graduate).toEqual([['N/A', '', '', '']]);
    const backwards = { ...complete(), experience_na: false, experience: [{ position: 'P', office: 'O', start: '2024-01-01', end: '2023-01-01', present: false }] };
    expect(validateProfile(backwards, header).map(e => e.id)).toEqual(['profile-experience-0-end']);
  });

  it('detects when the application details behind the files change', () => {
    const changed = buildProfileHeader({ appliedPosition: 'RD', personalData });
    expect(headerSignature(changed)).not.toBe(headerSignature(header));
  });
});

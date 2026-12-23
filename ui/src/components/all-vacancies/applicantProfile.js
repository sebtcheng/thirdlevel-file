// Data side of the Accomplished Applicant Profile (document 11): pre-filling, checking and formatting.
// The Word, PDF and PowerPoint files are produced in applicantProfileFiles.js and applicantProfileSlide.js.
import { EXECUTIVE_POSITIONS, formatContactNumber } from './constants.js';

const PREFILL_LIMIT = 10;

export const TRAINING_TYPES = ['Managerial', 'Supervisory', 'Technical'];

export const EMPTY_ROWS = {
    college: { course: '', school: '', year: '', honors: '' },
    graduate: { course: '', school: '', year: '', honors: '' },
    eligibility: { title: '', date: '', rating: '' },
    experience: { position: '', start: '', end: '', present: false, office: '' },
    trainings: { title: '', type: '', start: '', end: '' },
    ratings: { period: '', rating: '' }
};

const text = (value) => String(value ?? '').trim();

// Any stored date as YYYY-MM-DD in Philippine time (database dates arrive as timestamps).
export const toDateInput = (value) => {
    if (!value) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
};

export const today = () => toDateInput(new Date().toISOString());

const toUsDate = (iso) => (iso ? `${iso.slice(5, 7)}/${iso.slice(8, 10)}/${iso.slice(0, 4)}` : '');

const monthsBetween = (start, end) => {
    const [sy, sm, sd] = start.split('-').map(Number);
    const [ey, em, ed] = end.split('-').map(Number);
    return (ey - sy) * 12 + (em - sm) - (ed < sd ? 1 : 0);
};

export const formatBirthDateAndAge = (value, asOf = today()) => {
    const iso = toDateInput(value);
    if (!iso) return '';
    const long = new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
    return `${long}, ${Math.floor(monthsBetween(iso, asOf) / 12)} years old`;
};

// Both dates count, so January 1 to December 31 is one year. Null when the dates are missing or run backwards.
const monthsOfService = (start, end) => {
    if (!start || !end || end < start) return null;
    const dayAfter = new Date(`${end}T00:00:00Z`);
    dayAfter.setUTCDate(dayAfter.getUTCDate() + 1);
    return monthsBetween(start, dayAfter.toISOString().slice(0, 10));
};

export const formatDuration = (start, end) => {
    const total = monthsOfService(start, end);
    if (total === null) return '';
    const years = Math.floor(total / 12);
    const months = total % 12;
    const parts = [];
    if (years) parts.push(`${years} year${years > 1 ? 's' : ''}`);
    if (months) parts.push(`${months} mo${months > 1 ? 's' : ''}`);
    return parts.join(', ') || 'Less than 1 mo';
};

// Details owned by the Profile & Designation tab. They are never edited in the profile itself.
export const buildProfileHeader = ({ appliedPosition, personalData, photo }) => ({
    position: EXECUTIVE_POSITIONS.find(p => p.code === appliedPosition)?.title || appliedPosition || '',
    name: [text(personalData.surname), [text(personalData.first_name), text(personalData.middle_name)].filter(Boolean).join(' ')].filter(Boolean).join(', '),
    mobile: formatContactNumber(personalData.contact_number),
    birth_date: toDateInput(personalData.date_of_birth),
    // The slide shows the ID picture, so a new picture makes the saved files outdated too.
    photo_id: photo?.binary_id || ''
});

const eligibilityKind = (title) => {
    if (/teacher|\bLET\b|\bLEPT\b|\bPBET\b/i.test(title)) return 'let';
    if (/\bEMT\b|management test/i.test(title)) return 'emt';
    if (/\bCES|career executive/i.test(title)) return 'ces';
    return title.toUpperCase();
};

// The answers in the form come first; the TIMON profile supplies missing dates, ratings and other eligibilities.
const buildEligibility = (eligibilityData, records) => {
    const stored = records
        .map(r => ({ title: text(r.eligibility_type), date: toDateInput(r.conferment_date), rating: text(r.rating) }))
        .filter(r => r.title);
    const rows = [];
    if (eligibilityData.ces_eligibility_stage && eligibilityData.ces_eligibility_stage !== 'None') {
        rows.push({ title: `CES: ${eligibilityData.ces_eligibility_stage}`, date: toDateInput(eligibilityData.ces_stage_date), rating: '' });
    }
    [['is_emt_passer', 'emt', 'Educational Management Test (EMT)'], ['is_let_passer', 'let', 'Licensure Examination for Teachers (LET)']]
        .forEach(([field, kind, title]) => {
            if (!eligibilityData[field]) return;
            const match = stored.find(r => eligibilityKind(r.title) === kind);
            rows.push({ title, date: match?.date || '', rating: match?.rating || '' });
        });
    const kinds = new Set(rows.map(r => eligibilityKind(r.title)));
    return [...rows, ...stored.filter(r => !kinds.has(eligibilityKind(r.title)))];
};

const buildExperience = (records) => records
    .flatMap(r => [
        { position: text(r.position_name), start: toDateInput(r.inclusive_date_start), end: toDateInput(r.inclusive_date_end), office: text(r.office) },
        ...(Array.isArray(r.oic_positions) ? r.oic_positions : []).map(o => ({
            position: text(o.oic_position_name), start: toDateInput(o.oic_start_date), end: toDateInput(o.oic_end_date), office: text(o.oic_office)
        }))
    ])
    .filter(r => r.position)
    .sort((a, b) => b.start.localeCompare(a.start))
    .map(r => ({ ...r, present: Boolean(r.start) && !r.end }));

// First version of the editable profile. `timon` is the applicant's TIMON profile, or null when there is none.
export const buildInitialProfile = ({ user, personalData, designationData, eligibilityData, timon }) => {
    const t = timon || {};
    const list = (value) => (Array.isArray(value) ? value : []);
    const withOffice = (...parts) => parts.map(text).filter(Boolean).join(', ');
    const designation = designationData.current_designation_preset === 'Other'
        ? designationData.current_designation_custom
        : designationData.current_designation_preset;
    const education = list(t.education_records).map(r => ({
        level: r.level, course: text(r.degree), school: text(r.institution), year: text(r.year_graduated), honors: ''
    }));
    const pickEducation = (college) => education
        .filter(r => (r.level === 'Bachelor') === college)
        .map(({ level: _level, ...row }) => row);
    const experience = buildExperience(list(t.position_history));
    const trainings = list(t.training_records)
        .map(r => ({ title: text(r.training_name), type: '', start: toDateInput(r.inclusive_date_start), end: toDateInput(r.inclusive_date_end) }))
        .filter(r => r.title);
    const ratings = [
        [t.performance_rating_1_period, t.performance_rating_1, 'IPCRF/OPCRF'],
        [t.performance_rating_2_period, t.performance_rating_2, 'IPCRF/OPCRF'],
        [t.cespes_rating_1_period, t.cespes_1_rating, 'CESPES'],
        [t.cespes_rating_2_period, t.cespes_2_rating, 'CESPES']
    ].filter(([, rating]) => text(rating))
        .map(([period, rating, kind]) => ({ period: [text(period), `(${kind})`].filter(Boolean).join(' '), rating: text(rating) }));

    const orBlank = (rows, key) => (rows.length ? rows : [{ ...EMPTY_ROWS[key] }]);
    return {
        email: text(user?.email),
        current_position: withOffice(personalData.current_position, personalData.plantilla_office),
        current_designation: designationData.is_assigned_third_level === 'Yes'
            ? withOffice(designation, designationData.assigned_oic_division || designationData.assigned_oic_region)
            : 'N/A',
        college: orBlank(pickEducation(true), 'college'),
        graduate: orBlank(pickEducation(false), 'graduate'),
        eligibility: orBlank(buildEligibility(eligibilityData, list(t.eligibility_records)), 'eligibility'),
        experience: orBlank(experience.slice(0, PREFILL_LIMIT), 'experience'),
        experience_na: false,
        trainings: orBlank(trainings.slice(0, PREFILL_LIMIT), 'trainings'),
        ratings: orBlank(ratings, 'ratings'),
        ratings_na: false,
        // Shown in the editor, so nobody assumes the list is complete.
        omitted: {
            experience: Math.max(0, experience.length - PREFILL_LIMIT),
            trainings: Math.max(0, trainings.length - PREFILL_LIMIT)
        }
    };
};

export const isBlankRow = (row) => Object.values(row).every(value => !text(value === false ? '' : value));

export const filledRows = (rows) => rows.filter(row => !isBlankRow(row));

export const profileFieldId = (...parts) => `profile-${parts.join('-')}`;

// Returns [{ id, message }] for FormErrorSummary; ids match the inputs in the editor.
export const validateProfile = (profile, header) => {
    const errors = [];
    const need = (value, id, message) => { if (!text(value)) errors.push({ id, message }); };

    need(header.birth_date, profileFieldId('birth_date'), 'Add your date of birth in the Profile & Designation tab.');
    need(profile.email, profileFieldId('email'), 'Enter your email address.');
    need(profile.current_position, profileFieldId('current_position'), 'Enter your current position and assignment.');
    need(profile.current_designation, profileFieldId('current_designation'), 'Enter your current designation, or N/A.');

    // Blank rows are ignored, except the first row of a required section.
    const eachRow = (key, required, label, check) => profile[key].forEach((row, i) => {
        if (isBlankRow(row) && !(required && i === 0 && filledRows(profile[key]).length === 0)) return;
        check(row, (field) => profileFieldId(key, i, field), `${label} ${i + 1}`);
    });
    const checkEducation = (row, id, label) => {
        need(row.course, id('course'), `${label}: enter the course.`);
        need(row.school, id('school'), `${label}: enter the school or university.`);
        need(row.year, id('year'), `${label}: enter the year graduated.`);
    };
    const checkDates = (row, id, label) => {
        need(row.start, id('start'), `${label}: enter the start date.`);
        if (row.present) return;
        need(row.end, id('end'), `${label}: enter the end date.`);
        if (row.start && row.end && row.end < row.start) errors.push({ id: id('end'), message: `${label}: the end date must be on or after the start date.` });
    };

    eachRow('college', true, 'College degree', checkEducation);
    eachRow('graduate', false, 'Graduate studies', checkEducation);
    eachRow('eligibility', false, 'Eligibility', (row, id, label) => need(row.title, id('title'), `${label}: enter the eligibility.`));
    if (!profile.experience_na) {
        eachRow('experience', true, 'Managerial experience', (row, id, label) => {
            need(row.position, id('position'), `${label}: enter the position or designation.`);
            need(row.office, id('office'), `${label}: enter the office or agency.`);
            checkDates(row, id, label);
        });
    }
    eachRow('trainings', false, 'Training', (row, id, label) => {
        need(row.title, id('title'), `${label}: enter the training title.`);
        need(row.type, id('type'), `${label}: select the type of activity.`);
        checkDates(row, id, label);
    });
    if (!profile.ratings_na) {
        eachRow('ratings', true, 'Performance rating', (row, id, label) => {
            need(row.period, id('period'), `${label}: enter the rating period.`);
            need(row.rating, id('rating'), `${label}: enter the rating.`);
        });
    }
    return errors;
};

// The profile as plain text, in the order of the official template. Empty sections read "N/A".
export const toProfileDocument = (profile, header, asOf = today()) => {
    const dates = (row) => `${toUsDate(row.start)} to ${row.present ? 'Present' : toUsDate(row.end)}`;
    const rows = (key, columns, notApplicable = false) => {
        const filled = notApplicable ? [] : filledRows(profile[key]).map(columns).map(cells => cells.map(text));
        return filled.length ? filled : [columns(EMPTY_ROWS[key]).map((_cell, i) => (i === 0 ? 'N/A' : ''))];
    };
    const education = (r) => [r.course, r.school, r.year, r.honors];
    const designation = text(profile.current_designation);
    return {
        position: header.position,
        name: header.name,
        assignment: designation && !/^n\/?a$/i.test(designation) ? designation : text(profile.current_position),
        details: [profile.current_position, designation, profile.email, header.mobile, formatBirthDateAndAge(header.birth_date, asOf)].map(text),
        college: rows('college', education),
        graduate: rows('graduate', education),
        eligibility: rows('eligibility', r => [r.title, toUsDate(r.date), r.rating]),
        experience: rows('experience', r => [r.position, r.start ? dates(r) : '', formatDuration(r.start, r.present ? asOf : r.end), r.office], profile.experience_na),
        trainings: rows('trainings', r => [r.title, r.type, r.start ? dates(r) : '']),
        ratings: rows('ratings', r => [r.period, r.rating], profile.ratings_na)
    };
};

// Most rows the slide has room for. The Word and PDF files list everything.
export const SLIDE_LIMITS = { experience: 5, education: 5, ratings: 4, eligibility: 4 };

const yearOf = (value) => Number(text(value).match(/\b(?:19|20)\d{2}\b/g)?.pop()) || 0;

// The same profile for the one-page PowerPoint template: shortened to fit, with the newest education and ratings first.
export const toProfileSlide = (profile, header, asOf = today()) => {
    const rows = (key, records, columns) => {
        const cells = records.slice(0, SLIDE_LIMITS[key]).map(columns).map(row => row.map(text));
        return cells.length ? cells : [['N/A']];
    };
    const shortDuration = (start, end) => {
        const total = monthsOfService(start, end);
        if (total === null) return '';
        const years = Math.floor(total / 12);
        const months = total % 12;
        return [years && `${years} yr${years > 1 ? 's' : ''}.`, months && `${months} mo${months > 1 ? 's' : ''}.`].filter(Boolean).join(', ') || 'Less than 1 mo.';
    };
    const shortEligibility = (title) => text(title)
        .replace(/^CES: (Appointed to )?/, '')
        .replace(/^CESO Rank /, 'CESO ')
        .replace(/^.*\((EMT|LET)\)$/, '$1');
    // Kept in the applicant's own order, which they can change in the editor.
    const experience = profile.experience_na ? [] : filledRows(profile.experience);
    const education = [...filledRows(profile.graduate), ...filledRows(profile.college)].sort((a, b) => yearOf(b.year) - yearOf(a.year));
    const ratings = profile.ratings_na ? [] : filledRows(profile.ratings).sort((a, b) => yearOf(b.period) - yearOf(a.period));
    const birthDate = toDateInput(header.birth_date);
    return {
        position: header.position,
        name: header.name,
        assignment: toProfileDocument(profile, header, asOf).assignment,
        age: birthDate ? String(Math.floor(monthsBetween(birthDate, asOf) / 12)) : '',
        experience: rows('experience', experience, r => [r.position, r.office, shortDuration(r.start, r.present ? asOf : r.end)]),
        education: rows('education', education, r => [r.school, r.course, r.year]),
        ratings: rows('ratings', ratings, r => [r.period, r.rating]),
        eligibility: rows('eligibility', filledRows(profile.eligibility), r => [shortEligibility(r.title), toUsDate(r.date)])
    };
};

const educationLevel = (course) => {
    if (/\b(doctor|doctorate|ph\.?\s?d|ed\.?\s?d|j\.?d)\b/i.test(course)) return 'Doctorate';
    return /\bmaster|\bM\.?\s?(A|S|BA|PA|AED|ED|EM)\b/i.test(course) ? "Master's Degree" : 'Graduate Studies';
};

// The same profile for the first page of the PDF, which follows the PowerPoint exported from the TIMON profile.
export const toProfilePdfSlide = (profile, header, asOf = today()) => {
    const slide = toProfileSlide(profile, header, asOf);
    const listed = (rows) => rows.filter(row => row.length > 1); // Without the N/A row.
    const education = [
        ...filledRows(profile.graduate).map(r => [educationLevel(text(r.course)), text(r.course), text(r.year)]),
        ...filledRows(profile.college).map(r => ['Baccalaureate', text(r.course), text(r.year)])
    ].sort((a, b) => yearOf(b[2]) - yearOf(a[2])).slice(0, SLIDE_LIMITS.education);
    const levels = ['Doctorate', "Master's Degree", 'Graduate Studies', 'Baccalaureate'];
    const designation = text(profile.current_designation);
    return {
        name: slide.name,
        age: slide.age,
        currentPosition: text(profile.current_position),
        designation: /^n\/?a$/i.test(designation) ? '' : designation,
        experience: listed(slide.experience),
        // Levels without a record show a dash; "Graduate Studies" appears only when used.
        education: levels.flatMap(level => {
            const rows = education.filter(r => r[0] === level);
            return rows.length || level === 'Graduate Studies' ? rows : [[level, '-', '-']];
        }),
        ratings: listed(slide.ratings).map(([period, rating]) => [period, String(yearOf(period) || '-'), rating]),
        eligibility: filledRows(profile.eligibility).slice(0, SLIDE_LIMITS.eligibility).map(r => [
            text(r.title),
            [text(r.rating) && `Rating: ${text(r.rating)}`, r.date && (text(r.rating) ? `Date: ${toUsDate(r.date)}` : toUsDate(r.date))].filter(Boolean).join(' | ') || '-'
        ])
    };
};

// Changes when details taken from the application form change, which makes the saved files outdated.
export const headerSignature = (header) => JSON.stringify(header);

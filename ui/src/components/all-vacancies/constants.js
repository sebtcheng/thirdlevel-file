export const EXECUTIVE_POSITIONS = [
    {
        code: 'RD',
        title: 'Regional Director (RD)',
        desc: 'Executive leadership of regional educational operations and policy implementation.'
    },
    {
        code: 'ARD',
        title: 'Assistant Regional Director (ARD)',
        desc: 'Executive assistance in regional management and strategic program direction.'
    },
    {
        code: 'SDS',
        title: 'Schools Division Superintendent (SDS)',
        desc: 'Executive supervision of schools division governance and instructional delivery.'
    },
    {
        code: 'ASDS',
        title: 'Assistant Schools Division Superintendent (ASDS)',
        desc: 'Executive assistance in divisional supervision and institutional operations.'
    }
];

export const DEPED_REGIONS = [
    'Central Office',
    'Region I',
    'Region II',
    'Region III',
    'Region IV-A',
    'Region IV-B',
    'Region V',
    'Region VI',
    'Region VII',
    'Region VIII',
    'Region IX',
    'Region X',
    'Region XI',
    'Region XII',
    'CARAGA',
    'CAR',
    'NCR',
    'NIR',
    'BARMM'
];

// Target Region options exclude Central Office and BARMM (used in Target Executive Designation & Region).
export const TARGET_DEPED_REGIONS = DEPED_REGIONS.filter(
    (region) => region !== 'Central Office' && region !== 'BARMM'
);

// The masterlist stores CARAGA's divisions under "Region XIII".
export const REGION_ALIASES = { CARAGA: 'Region XIII' };

// Used only when the masterlist has no divisions for a region.
export const FALLBACK_REGION_DIVISIONS = {
    BARMM: [
        'Basilan', 'Cotabato City', 'Lamitan City', 'Lanao del Sur I', 'Lanao del Sur II',
        'Maguindanao del Norte', 'Maguindanao del Sur', 'Marawi City', 'Sulu', 'Tawi-Tawi'
    ]
};

// Division options for a region: masterlist data (case-insensitive, with aliases), then the fallback list,
// then "Regional Office" once a region is chosen.
export const getDivisionOptions = (regionDivisions, region) => {
    if (!region) return [];
    const target = (REGION_ALIASES[region] || region).toUpperCase();
    const key = Object.keys(regionDivisions || {}).find(k => k.toUpperCase() === target);
    if (key && regionDivisions[key]?.length) return regionDivisions[key];
    const fbKey = Object.keys(FALLBACK_REGION_DIVISIONS).find(k => k.toUpperCase() === target);
    return fbKey ? FALLBACK_REGION_DIVISIONS[fbKey] : ['Regional Office'];
};

export const CES_STAGES = [
    'Appointed to CESO Rank VI',
    'Appointed to CESO Rank V',
    'Appointed to CESO Rank IV',
    'Appointed to CESO Rank III',
    'Conferred CES Eligibility',
    'Stage 4 (Board Interview)',
    'Stage 3 (Performance Validation)',
    'Stage 2 (Assessment Center)',
    'Stage 1 (CES Written Examination)',
    'None'
];

export const DESIGNATION_PRESETS = [
    'OIC-SDS (Officer-in-Charge of the Office of the Schools Division Superintendent)',
    'OIC-ASDS (Officer-in-Charge of the Office of the Assistant Schools Division Superintendent)',
    'N/A',
    'Other'
];

// Upload limit per file. Keep in step with api/src/features/pooling/documentUpload.js.
export const DEFAULT_MAX_FILE_MB = 10;
export const getMaxFileMb = (doc) => doc?.maxFileMb || DEFAULT_MAX_FILE_MB;

export const REQUIRED_DOCUMENTS = [
    {
        key: 'letter_of_intent',
        binaryKey: 'letter_of_intent_binary_id',
        nameKey: 'letter_of_intent_filename',
        label: '1. Letter of Intent',
        instruction: 'Addressed to Secretary Sonny Angara (PDF only)',
        accept: '.pdf,application/pdf',
        isPdf: true,
        required: true
    },
    {
        key: 'pds',
        binaryKey: 'pds_binary_id',
        nameKey: 'pds_filename',
        label: '2. Personal Data Sheet (PDS) CSC Form 212',
        instruction: 'Must be notarized within the last 6 months (PDF only)',
        accept: '.pdf,application/pdf',
        isPdf: true,
        required: true
    },
    {
        key: 'work_experience_sheet',
        binaryKey: 'work_experience_sheet_binary_id',
        nameKey: 'work_experience_sheet_filename',
        label: '3. PDS - Work Experience Sheet',
        instruction: 'Attachment to CSC Form 212 (PDF only)',
        accept: '.pdf,application/pdf',
        isPdf: true,
        required: true
    },
    {
        key: 'cv',
        binaryKey: 'cv_binary_id',
        nameKey: 'cv_filename',
        label: '4. Curriculum Vitae (CV)',
        instruction: 'Comprehensive curriculum vitae (PDF only)',
        accept: '.pdf,application/pdf',
        isPdf: true,
        required: true
    },
    {
        key: 'outstanding_accomplishments',
        binaryKey: 'outstanding_accomplishments_binary_id',
        nameKey: 'outstanding_accomplishments_filename',
        label: '5. Outstanding Accomplishments',
        instruction: 'Supported by certificates, citations, or relevant evidence (PDF only)',
        maxFileMb: 100,
        accept: '.pdf,application/pdf',
        isPdf: true,
        required: false
    },
    {
        key: 'service_records',
        binaryKey: 'service_records_binary_id',
        nameKey: 'service_records_filename',
        label: '6. Service Records',
        instruction: 'Updated and certified government / DepEd service record (PDF only)',
        accept: '.pdf,application/pdf',
        isPdf: true,
        required: true
    },
    {
        key: 'transcript_of_records',
        binaryKey: 'transcript_of_records_binary_id',
        nameKey: 'transcript_of_records_filename',
        label: '7. Transcript of Records (TOR)',
        instruction: 'Baccalaureate and post-graduate degree transcripts (PDF only)',
        accept: '.pdf,application/pdf',
        isPdf: true,
        required: true
    },
    {
        key: 'performance_eval',
        binaryKey: 'performance_eval_binary_id',
        nameKey: 'performance_eval_filename',
        label: '8. Performance Evaluation Records',
        instruction: 'Based on your Profile & Designation (PDF only)',
        // Applicants only see the parts for their type (DepEd or external).
        // Each part is its own upload box, saved under its own doc_type. `key` above only holds
        // files from applications submitted before the parts existed.
        multiple: true,
        parts: [
            { key: 'ipcrf_opcrf', external: false, group: 'For DepEd applicants', label: 'IPCRF/OPCRF (FY 2025)', completes: true },
            { key: 'cespes', external: false, group: 'For DepEd applicants', label: 'CESPES (3 previous semesters), if applicable', multiple: true, maxFiles: 3 },
            { key: 'performance_evaluation_record', external: true, group: 'For external applicants', label: 'Any performance evaluation record', multiple: true, maxFiles: 2, completes: true }
        ].map(part => ({ ...part, parentKey: 'performance_eval', accept: '.pdf,application/pdf', isPdf: true })),
        accept: '.pdf,application/pdf',
        isPdf: true,
        required: true
    },
    {
        key: 'self_certification',
        binaryKey: 'self_certification_binary_id',
        nameKey: 'self_certification_filename',
        label: '9. Self-Certification',
        instruction: 'Self-certification disclosing all administrative/civil/criminal charges, if there are any, together with the executive summary of pending cases, copies of complaints, counter-affidavits, and other supporting documents',
        accept: '.pdf,application/pdf',
        isPdf: true,
        required: true
    },
    {
        key: 'id_picture',
        binaryKey: 'id_picture_binary_id',
        nameKey: 'id_picture_filename',
        label: '10. ID Picture (2x2)',
        instruction: 'Recent 2x2-sized colored photo with white background (JPG/PNG/WebP only)',
        accept: 'image/jpeg,image/png,image/webp',
        isImage: true,
        required: true
    },
    {
        key: 'applicant_profile_doc',
        binaryKey: 'applicant_profile_doc_binary_id',
        nameKey: 'applicant_profile_doc_filename',
        label: '11. Accomplished Applicant Profile',
        instruction: 'Filled in here using your application details. The PDF, Word and PowerPoint files are created for you.',
        generated: true,
        accept: '.pdf,application/pdf,.doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        isPdf: true,
        isWord: true,
        multiple: true,
        required: true
    },
    {
        key: 'innovations',
        binaryKey: 'innovations_binary_id',
        nameKey: 'innovations_filename',
        label: '12. Abstract of Innovations',
        instruction: 'Abstract of Innovations, project documentation, or any proof of implementation highlighting specific contribution, including narrative of its impact (PDF only)',
        maxFileMb: 100,
        accept: '.pdf,application/pdf',
        isPdf: true,
        required: true
    },
    {
        key: 'other_documents',
        binaryKey: 'other_documents_binary_id',
        nameKey: 'other_documents_filename',
        label: '13. Other Relevant Documents',
        instruction: 'Any other credentials, special orders, or supporting documents (PDF only)',
        accept: '.pdf,application/pdf',
        isPdf: true,
        required: false
    }
];

// Asked for in the questionnaire when any statutory disclosure is answered "Yes".
export const CASE_DOCUMENTS = {
    key: 'case_documents',
    label: 'Executive Summary of Pending Case/s, Copies of Complaints, Counter-Affidavits, and Other Supporting Documents',
    accept: '.pdf,application/pdf',
    isPdf: true,
    multiple: true,
    maxFiles: 10
};

export const STATUTORY_KEYS = [
    'pending_admin_case',
    'guilty_admin_details',
    'criminally_charged_details',
    'convicted_crime_details'
];

// The form saves the answers under statutory_declarations; some older records keep them at the top level.
export const getStatutoryAnswer = (responses, key) =>
    responses?.statutory_declarations?.[key] ?? responses?.[key];

export const hasStatutoryYes = (answers) =>
    STATUTORY_KEYS.some(key => String(answers?.[key] ?? '').toLowerCase() === 'yes');

export const isPdfAttachment = (f) =>
    Boolean(f && (f.mime_type === 'application/pdf' || /\.pdf$/i.test(f.file_name || '')));

export const isWordAttachment = (f) =>
    Boolean(f && (
        f.mime_type === 'application/msword' ||
        f.mime_type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
        /\.(doc|docx)$/i.test(f.file_name || '')
    ));

export const isSlideAttachment = (f) =>
    Boolean(f && (
        f.mime_type === 'application/vnd.openxmlformats-officedocument.presentationml.presentation' ||
        /\.pptx$/i.test(f.file_name || '')
    ));

export const isDocumentComplete = (docConfig, attached) => {
    if (!docConfig) return false;
    if (docConfig.multiple) {
        const list = Array.isArray(attached) ? attached.filter(Boolean) : attached ? [attached] : [];
        if (docConfig.isPdf && docConfig.isWord) {
            return list.some(isPdfAttachment) && list.some(isWordAttachment);
        }
        return list.length > 0;
    }
    return Boolean(attached);
};

// The upload boxes of a card that apply to this applicant type.
export const getDocumentParts = (doc, isExternal) =>
    doc.parts?.filter(part => part.external === Boolean(isExternal));

// Same check for a whole card: one with parts is done once its main part has a file.
export const isCardComplete = (doc, documents, isExternal = false) =>
    isDocumentComplete(doc, documents[doc.key])
    || Boolean(getDocumentParts(doc, isExternal)?.some(part => part.completes && isDocumentComplete(part, documents[part.key])));

export const formatContactNumber = (val) => {
    const digits = (val || '').replace(/\D/g, '').slice(0, 11);
    if (digits.length <= 4) return digits;
    if (digits.length <= 7) return `${digits.slice(0, 4)}-${digits.slice(4)}`;
    return `${digits.slice(0, 4)}-${digits.slice(4, 7)}-${digits.slice(7, 11)}`;
};


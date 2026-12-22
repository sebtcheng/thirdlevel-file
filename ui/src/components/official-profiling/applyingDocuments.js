// Extra files asked only from officials who switched on "Applying for a Position".
// The registry's completion query (api officials-registry/controller.js) uses the same lists: change both together.
export const APPLICATION_DOCUMENTS = [
    { id: 'wes', label: 'Accomplished Work Experience Sheet (WES)', note: 'PDF - properly signed & notarized', accept: '.pdf' },
    { id: 'cv', label: 'Comprehensive Curriculum Vitae', note: 'PDF format', accept: '.pdf' },
];

export const APPLICATION_CLEARANCES = [
    { id: 'ombudsman_clearance', label: 'Clearance from the Office of the Ombudsman', note: 'PDF format', accept: '.pdf' },
    { id: 'sandiganbayan_clearance', label: 'Clearance from Sandiganbayan', note: 'PDF format', accept: '.pdf' },
    { id: 'csc_clearance', label: 'Clearance from Civil Service Commission', note: 'PDF format', accept: '.pdf' },
    { id: 'nbi_clearance', label: 'Clearance from National Bureau of Investigation', note: 'PDF format', accept: '.pdf' },
    { id: 'deped_clearance', label: 'Certificate of No Pending Case', note: 'PDF - issued by the DepEd Regional Office', accept: '.pdf' },
];

// True when the official is not applying, or has uploaded every file in the list.
export const hasApplicationFiles = (profile, documents) =>
    !profile.is_applying_for_position || documents.every(({ id }) => Boolean(profile[`${id}_binary_id`]));

// A position with a From date and no To date is still held ("Present").
export const markPresentPositions = (positions) => (positions || []).map(pos => ({
    ...pos,
    is_current: Boolean(pos.start_date && !pos.end_date),
    oic_positions: (pos.oic_positions || []).map(oic => ({
        ...oic,
        is_current: Boolean(oic.oic_start_date && !oic.oic_end_date)
    }))
}));

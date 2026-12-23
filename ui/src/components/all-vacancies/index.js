export { default as ExecutivePositionSection } from './ExecutivePositionSection';
export { default as PersonalEmploymentSection } from './PersonalEmploymentSection';
export { default as DesignationOICSection } from './DesignationOICSection';
export { default as EligibilitiesSection } from './EligibilitiesSection';
export { default as TwelveDocumentsSection } from './TwelveDocumentsSection';
export { default as StatutoryDeclarationsSection } from './StatutoryDeclarationsSection';
export { default as ApplicationHeader } from './ApplicationHeader';
export { default as ApplicationActionBar } from './ApplicationActionBar';

// Backwards compatibility aliases
export { default as DesignationSection } from './ExecutivePositionSection';
export { default as StatutoryAndDocsSection } from './StatutoryDeclarationsSection';

export * from './constants';
export { buildProfileHeader, headerSignature } from './applicantProfile.js';
export { clearProfileDraft } from './ApplicantProfileEditor.jsx';

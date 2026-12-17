import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckCircle as FiCheckCircle, Warning as FiAlertTriangle, Lock as FiLock, SignIn as FiLogIn, UserPlus as FiUserPlus, Clock as FiClock, User as FiUser, SpinnerGap as FiLoader, Clipboard as FiClipboard, CloudArrowUp as FiUploadCloud } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import PageTransition from '../components/PageTransition';
import { apiUrl } from '../utils/api';
import { fetchLookupJson } from '../utils/lookupCache';
import Swal from 'sweetalert2';
import FormErrorSummary from '../components/forms/FormErrorSummary.jsx';
import { Sidebar, MobileDrawer, MobileToggleBar } from '../components/official-profiling';
import {
    ExecutivePositionSection,
    PersonalEmploymentSection,
    DesignationOICSection,
    EligibilitiesSection,
    TwelveDocumentsSection,
    StatutoryDeclarationsSection,
    ApplicationHeader,
    ApplicationActionBar,
    EXECUTIVE_POSITIONS,
    REQUIRED_DOCUMENTS,
    CASE_DOCUMENTS,
    getDocumentParts,
    hasStatutoryYes,
    isCardComplete,
    isDocumentComplete,
    buildProfileHeader,
    headerSignature,
    clearProfileDraft,
    formatContactNumber
} from '../components/all-vacancies';

const AllVacancies = () => {
    const navigate = useNavigate();
    // /timon-applications/:applicationId opens one past submission read-only; /timon-applications/new is the form.
    const { applicationId } = useParams();
    const { user, token, logout } = useAuth();

    // Intake window state
    const [windowLoading, setWindowLoading] = useState(true);
    const [intakeWindow, setIntakeWindow] = useState({
        isOpen: false,
        message: '',
        intake_start_date: null,
        intake_end_date: null
    });

    // Step 1: Executive Position & Region
    const [errors, setErrors] = useState([]);
    const [appliedPosition, setAppliedPosition] = useState('');
    const [targetRegion, setTargetRegion] = useState('');

    // Step 2: Personal Details & Current Employment
    const [personalData, setPersonalData] = useState({
        surname: (user?.last_name || '').toUpperCase(),
        first_name: (user?.first_name || '').toUpperCase(),
        middle_name: (user?.middle_name || '').toUpperCase(),
        date_of_birth: user?.birth_date || '',
        contact_number: formatContactNumber(user?.contact_number || user?.contact_details || ''),
        current_position: user?.position || user?.current_position || '',
        plantilla_office: user?.office || user?.plantilla_office || ''
    });

    // Step 3: Designation & OIC Assignment
    const [designationData, setDesignationData] = useState({
        is_assigned_third_level: 'No',
        designation_capacity: '',
        current_designation_preset: 'N/A',
        current_designation_custom: '',
        assigned_oic_region: '',
        assigned_oic_division: '',
        assigned_oic_office: ''
    });

    // Step 4: Examination & CES Eligibilities
    const [eligibilityData, setEligibilityData] = useState({
        is_let_passer: false,
        is_emt_passer: false,
        ces_eligibility_stage: 'Stage 1 (CES Written Examination)',
        ces_stage_date: ''
    });

    // Step 5: Required Document Attachments
    const [documents, setDocuments] = useState({
        letter_of_intent: null,
        pds: null,
        work_experience_sheet: null,
        cv: null,
        outstanding_accomplishments: null,
        service_records: null,
        transcript_of_records: null,
        performance_eval: null,
        ipcrf_opcrf: null,
        cespes: null,
        performance_evaluation_record: null,
        self_certification: null,
        id_picture: null,
        applicant_profile_doc: null,
        innovations: null,
        other_documents: null,
        case_documents: null
    });
    const [uploadingDoc, setUploadingDoc] = useState({});
    // Answers behind the generated Applicant Profile files (document 11); null until they are saved.
    const [profileAnswers, setProfileAnswers] = useState(null);

    // Step 6: Statutory Background Disclosures
    const [statutoryData, setStatutoryData] = useState({
        pending_admin_case: 'No',
        guilty_admin_details: 'No',
        criminally_charged_details: 'No',
        convicted_crime_details: 'No'
    });
    const needsCaseDocuments = hasStatutoryYes(statutoryData);
    const caseDocumentsComplete = !needsCaseDocuments || isDocumentComplete(CASE_DOCUMENTS, documents[CASE_DOCUMENTS.key]);

    // Tab navigation state
    const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'questionnaire' | 'documents'
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const scrollAreaRef = useRef(null);

    // Submission status
    const [submitting, setSubmitting] = useState(false);
    const [submittedApplication, setSubmittedApplication] = useState(null);
    // Existing submission in the active application period (read-only mode)
    const [isReadOnly, setIsReadOnly] = useState(false);
    const [existingSubmission, setExistingSubmission] = useState(null);
    const [candidateHistory, setCandidateHistory] = useState([]);

    const NON_PENDING_STATUSES = ['rejected', 'disqualified', 'cancelled', 'withdrawn'];
    const hasDuplicatePending = !isReadOnly && Boolean(appliedPosition && targetRegion && candidateHistory.some(item =>
        item.applied_position === appliedPosition &&
        item.target_region === targetRegion &&
        !NON_PENDING_STATUSES.includes(String(item.status || 'submitted').toLowerCase())
    ));
    const duplicatePositionRegionError = hasDuplicatePending
        ? `You already have a pending application for ${appliedPosition} in ${targetRegion}. Please select a different region or position.`
        : '';

    const isExternal = Boolean(personalData.is_external) || personalData.plantilla_region === 'External';

    // The generated files are outdated when the details they were created from have changed since.
    const profileHeader = buildProfileHeader({ appliedPosition, personalData, photo: documents.id_picture });
    const profileOutdated = !isReadOnly && profileAnswers?.signature !== headerSignature(profileHeader);
    const isRequiredDocumentDone = (doc) => isCardComplete(doc, documents, isExternal) && !(doc.generated && profileOutdated);

    // Tab definitions
    const tabs = [
        {
            id: 'profile',
            label: 'Profile & Designation',
            icon: FiUser,
            isComplete: Boolean(appliedPosition && targetRegion && personalData.surname && personalData.first_name && (isReadOnly || personalData.date_of_birth) && personalData.contact_number && personalData.current_position && personalData.plantilla_office)
        },
        {
            id: 'questionnaire',
            label: 'Questionnaire',
            icon: FiClipboard,
            isComplete: Boolean(eligibilityData.ces_eligibility_stage) && (isReadOnly || caseDocumentsComplete)
        },
        {
            id: 'documents',
            label: 'Document Uploads',
            icon: FiUploadCloud,
            isComplete: isReadOnly || REQUIRED_DOCUMENTS.filter(d => d.required).every(isRequiredDocumentDone)
        }
    ];

    const isTabCompleted = (id) => Boolean(tabs.find(t => t.id === id)?.isComplete);

    // Progress counts the required answers and documents the applicant has to provide.
    const requiredItems = [
        appliedPosition,
        targetRegion,
        personalData.surname,
        personalData.first_name,
        isReadOnly || personalData.date_of_birth,
        personalData.contact_number,
        personalData.current_position,
        ...(isExternal ? [personalData.plantilla_office] : [personalData.plantilla_region, personalData.plantilla_division]),
        ...(designationData.is_assigned_third_level === 'Yes'
            ? [designationData.designation_capacity, designationData.current_designation_preset && designationData.current_designation_preset !== 'N/A']
            : []),
        ...(needsCaseDocuments ? [caseDocumentsComplete] : []),
        ...REQUIRED_DOCUMENTS.filter(d => d.required).map(isRequiredDocumentDone)
    ];
    const completeness = Math.round((requiredItems.filter(Boolean).length / requiredItems.length) * 100);

    // Desktop scrolls the form area; mobile scrolls the page.
    const scrollToTop = () => {
        scrollAreaRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Fetch window status on mount
    useEffect(() => {
        let alive = true;
        const fetchStatus = async () => {
            setWindowLoading(true);
            try {
                // Short TTL: collapses the StrictMode double-mount into one request without serving stale status.
                const data = await fetchLookupJson('/api/pooling/status', { ttlMs: 3000, returnErrorBody: true });
                if (!alive) return;
                if (data.success) {
                    setIntakeWindow({
                        isOpen: Boolean(data.isOpen),
                        message: data.message || '',
                        intake_start_date: data.intake_start_date,
                        intake_end_date: data.intake_end_date
                    });
                } else {
                    setIntakeWindow({
                        isOpen: false,
                        message: data.error || 'TIMON applications window is currently closed.',
                        intake_start_date: null,
                        intake_end_date: null
                    });
                }
            } catch (err) {
                if (!alive) return;
                console.error('[TIMON Applications] Failed to fetch window status:', err);
                setIntakeWindow({
                    isOpen: false,
                    message: 'Could not connect to the TIMON applications service.',
                    intake_start_date: null,
                    intake_end_date: null
                });
            } finally {
                if (alive) setWindowLoading(false);
            }
        };

        fetchStatus();
        return () => { alive = false; };
    }, []);

    // Fills the form from a saved submission and locks it.
    const applySubmission = (app) => {
        const qr = app.questionnaire_responses || {};
        setExistingSubmission(app);
        setIsReadOnly(true);
        setAppliedPosition(app.applied_position || '');
        setTargetRegion(app.target_region || '');
        if (qr.personal_employment) setPersonalData(prev => ({ ...prev, ...qr.personal_employment }));
        if (qr.designation_oic) setDesignationData(prev => ({ ...prev, ...qr.designation_oic }));
        if (qr.eligibilities) setEligibilityData(prev => ({ ...prev, ...qr.eligibilities }));
        if (qr.statutory_declarations) setStatutoryData(prev => ({ ...prev, ...qr.statutory_declarations }));
        const docs = {};
        const docConfigs = [...REQUIRED_DOCUMENTS.flatMap(doc => [doc, ...(doc.parts || [])]), CASE_DOCUMENTS];
        (app.document_attachments || []).forEach(d => {
            if (!d?.doc_type) return;
            const targetKey = d.doc_type === 'applicant_profile_word' ? 'applicant_profile_doc' : d.doc_type;
            if (docConfigs.find(doc => doc.key === targetKey)?.multiple) {
                const prev = Array.isArray(docs[targetKey]) ? docs[targetKey] : docs[targetKey] ? [docs[targetKey]] : [];
                docs[targetKey] = [...prev, d];
            } else {
                docs[targetKey] = d;
            }
        });
        setDocuments(prev => ({ ...prev, ...docs }));
    };

    // History mode: load one of this registrant's submissions by id and force read-only.
    // New mode (/timon-applications/new): load candidate history so we can validate duplicate pending position + region.
    useEffect(() => {
        if (!token) return undefined;
        let alive = true;
        const headers = { Authorization: `Bearer ${token}` };
        const loadSubmission = async () => {
            try {
                if (applicationId) {
                    const res = await fetch(apiUrl(`/api/pooling/history/${encodeURIComponent(applicationId)}`), { headers });
                    if (!alive) return;
                    if (!res.ok) {
                        navigate('/timon-applications', { replace: true });
                        return;
                    }
                    const data = await res.json();
                    if (alive && data.success && data.application) applySubmission(data.application);
                    return;
                }

                const historyData = await fetchLookupJson('/api/pooling/history', { token, ttlMs: 3000 });
                if (alive && historyData?.data) {
                    setCandidateHistory(historyData.data);
                }
            } catch (err) {
                if (alive) console.error('[TIMON Applications] Failed to load existing submission:', err);
            }
        };
        loadSubmission();
        return () => { alive = false; };
    }, [token, applicationId]);

    // Sync authenticated user info when user changes
    useEffect(() => {
        if (user) {
            setPersonalData(prev => ({
                ...prev,
                surname: prev.surname || (user.last_name || '').toUpperCase(),
                first_name: prev.first_name || (user.first_name || '').toUpperCase(),
                middle_name: prev.middle_name || (user.middle_name || '').toUpperCase(),
                contact_number: prev.contact_number || formatContactNumber(user.contact_number || user.contact_details || ''),
                current_position: prev.current_position || user.position || user.current_position || '',
                plantilla_office: prev.plantilla_office || user.office || user.plantilla_office || ''
            }));
        }
    }, [user]);

    // Clear stale profile errors once the applicant leaves the profile tab.
    useEffect(() => {
        if (errors.length > 0 && activeTab !== 'profile') setErrors([]);
    }, [activeTab, errors.length]);

    const promptAuth = () => {
        Swal.fire({
            title: 'Authentication Required',
            text: 'Please sign in or register to submit your TIMON executive application.',
            icon: 'info',
            showCancelButton: true,
            confirmButtonText: 'Sign In',
            cancelButtonText: 'Register',
            confirmButtonColor: 'var(--color-brand-800)'
        }).then((result) => {
            if (result.isConfirmed) {
                navigate('/login?returnUrl=%2Ftimon-applications&redirect=%2Ftimon-applications', { state: { redirectTo: '/timon-applications', returnUrl: '/timon-applications', portal: 'applicant' } });
            } else if (result.dismiss === Swal.DismissReason.cancel) {
                navigate('/register?returnUrl=%2Ftimon-applications&redirect=%2Ftimon-applications', { state: { redirectTo: '/timon-applications', returnUrl: '/timon-applications', role: 'Third Level Applicant' } });
            }
        });
    };

    const validateProfileTab = () => {
        if (!user) {
            promptAuth();
            return false;
        }

        const found = [];
        if (!appliedPosition) found.push({ id: 'timon-position', message: 'Please select one of the four executive designations (RD, ARD, SDS, ASDS).' });
        if (!targetRegion) found.push({ id: 'timon-region', message: 'Please select a target DepEd region for your application.' });
        if (hasDuplicatePending) found.push({ id: 'timon-region', message: duplicatePositionRegionError });
        if (!personalData.surname) found.push({ id: 'field-surname', message: 'Please provide your Surname in ALL CAPS.' });
        if (!personalData.first_name) found.push({ id: 'field-first_name', message: 'Please provide your First Name in ALL CAPS.' });
        if (!personalData.date_of_birth) found.push({ id: 'field-date_of_birth', message: 'Please provide your Date of Birth.' });
        if (!personalData.contact_number) found.push({ id: 'field-contact_number', message: 'Please provide your 11-digit mobile/telephone contact number.' });
        if (!personalData.current_position) found.push({ id: 'field-current_position', message: 'Please provide your current position title.' });
        if (personalData.is_external || personalData.plantilla_region === 'External') {
            if (!personalData.plantilla_office) found.push({ id: 'field-plantilla_office', message: 'Please provide your current affiliation or office.' });
        } else {
            if (!personalData.plantilla_region) found.push({ id: 'field-plantilla_region', message: 'Please select the Region of your plantilla item.' });
            if (!personalData.plantilla_division) found.push({ id: 'field-plantilla_division', message: 'Please select the Division of your plantilla item.' });
        }
        if (designationData.is_assigned_third_level === 'Yes') {
            if (!designationData.designation_capacity) found.push({ id: 'field-designation_capacity', message: 'Please indicate whether you are an Officer-in-Charge (OIC) or Full-Fledged.' });
            if (!designationData.current_designation_preset || designationData.current_designation_preset === 'N/A') found.push({ id: 'field-current_designation_preset', message: 'Please select your current designation.' });
        }
        setErrors(found);
        if (found.length > 0) {
            scrollToTop();
            return false;
        }


        return true;
    };

    const validateQuestionnaireTab = () => {
        if (!user) {
            promptAuth();
            return false;
        }
        if (!caseDocumentsComplete) {
            Swal.fire({
                title: 'Supporting Documents Required',
                text: `You answered "Yes" to a statutory disclosure. Please upload the ${CASE_DOCUMENTS.label}.`,
                icon: 'warning',
                confirmButtonColor: 'var(--color-brand-800)'
            });
            return false;
        }
        return true;
    };

    const handleTabChange = (targetTabId) => {
        if (targetTabId === activeTab) return;
        if (isReadOnly) { setActiveTab(targetTabId); return; }

        // If advancing forward from profile tab
        if (activeTab === 'profile' && (targetTabId === 'questionnaire' || targetTabId === 'documents')) {
            if (!validateProfileTab()) return;
        }

        // If advancing from questionnaire to documents
        if (activeTab === 'questionnaire' && targetTabId === 'documents') {
            if (!validateQuestionnaireTab()) return;
        }

        // If jumping directly to documents from elsewhere
        if (targetTabId === 'documents' && !validateProfileTab()) {
            setActiveTab('profile');
            return;
        }
        if (targetTabId === 'documents' && !validateQuestionnaireTab()) {
            setActiveTab('questionnaire');
            return;
        }

        setActiveTab(targetTabId);
        scrollToTop();
    };

    const handleNext = () => {
        if (isReadOnly) {
            setActiveTab(activeTab === 'profile' ? 'questionnaire' : 'documents');
            scrollToTop();
            return;
        }
        if (activeTab === 'profile') {
            if (validateProfileTab()) {
                setActiveTab('questionnaire');
                scrollToTop();
            }
        } else if (activeTab === 'questionnaire') {
            if (validateQuestionnaireTab()) {
                setActiveTab('documents');
                scrollToTop();
            }
        }
    };

    const handlePrev = () => {
        if (activeTab === 'documents') {
            setActiveTab('questionnaire');
            scrollToTop();
        } else if (activeTab === 'questionnaire') {
            setActiveTab('profile');
            scrollToTop();
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // 1. Authentication Check
        if (!user) {
            promptAuth();
            return;
        }

        // 2. Validate Tab 1: Profile & Designation
        if (!validateProfileTab()) {
            setActiveTab('profile');
            return;
        }

        // 3. Validate Tab 2: Questionnaire
        if (!validateQuestionnaireTab()) {
            setActiveTab('questionnaire');
            return;
        }

        // 4. Validate Tab 3: Required Documents
        const missingDocs = REQUIRED_DOCUMENTS.filter(doc => doc.required && !isRequiredDocumentDone(doc));
        if (missingDocs.length > 0) {
            setActiveTab('documents');
            Swal.fire({
                title: 'Required Documents Missing',
                html: `<div class="text-left text-xs space-y-1"><p class="font-bold text-slate-700">Please complete the following required documents:</p><ul class="list-disc pl-5 text-rose-600">${missingDocs.map(d => `<li>${d.label}</li>`).join('')}</ul></div>`,
                icon: 'warning',
                confirmButtonColor: 'var(--color-brand-800)'
            });
            return;
        }

        setSubmitting(true);

        try {
            // Files in boxes for the other applicant type stay in the form but are not submitted.
            const hiddenKeys = REQUIRED_DOCUMENTS.flatMap(doc => getDocumentParts(doc, !isExternal) || []).map(part => part.key);
            // Case documents are only submitted while a disclosure is still answered "Yes".
            if (!needsCaseDocuments) hiddenKeys.push(CASE_DOCUMENTS.key);
            const documentAttachments = Object.entries(documents)
                .filter(([key]) => !hiddenKeys.includes(key))
                .flatMap(([, val]) => (Array.isArray(val) ? val : val ? [val] : []))
                .filter(Boolean);

            const effectiveDesignation = designationData.current_designation_preset === 'Other'
                ? designationData.current_designation_custom.trim()
                : designationData.current_designation_preset;

            const payload = {
                candidate_id: user.uid || user.TLOid || user.id || user.email || 'APP-' + Date.now(),
                candidate_name: `${personalData.surname}, ${personalData.first_name} ${personalData.middle_name || ''}`.trim(),
                first_name: personalData.first_name.trim(),
                last_name: personalData.surname.trim(),
                email: user.email || '',
                contact_number: personalData.contact_number.trim(),
                applied_position: appliedPosition,
                target_region: targetRegion,
                questionnaire_responses: {
                    personal_employment: personalData,
                    designation_oic: {
                        ...designationData,
                        effective_designation: effectiveDesignation
                    },
                    eligibilities: eligibilityData,
                    statutory_declarations: statutoryData,
                    applicant_profile: profileAnswers
                },
                document_attachments: documentAttachments
            };

            const headers = { 'Content-Type': 'application/json' };
            if (token) {
                headers.Authorization = `Bearer ${token}`;
            }

            const res = await fetch(apiUrl('/api/pooling/applications'), {
                method: 'POST',
                headers,
                body: JSON.stringify(payload)
            });

            const data = await res.json().catch(() => ({}));

            if (res.status === 409) {
                setActiveTab('profile');
                const dupMsg = data.error || `You already have a pending application for ${appliedPosition} in ${targetRegion}. Please select a different region or position.`;
                setErrors([{ id: 'timon-region', message: dupMsg }]);
                Swal.fire({
                    title: 'Pending Application Exists',
                    text: dupMsg,
                    icon: 'warning',
                    confirmButtonColor: 'var(--color-brand-800)'
                });
                return;
            }

            if (!res.ok || !data.success) {
                throw new Error(data.error || 'Failed to submit application.');
            }

            setSubmittedApplication(data.data);
            clearProfileDraft(user);
            setCandidateHistory(prev => [
                {
                    id: data.data?.id,
                    applied_position: appliedPosition,
                    target_region: targetRegion,
                    status: 'submitted',
                    submission_timestamp: data.data?.submission_timestamp || new Date().toISOString()
                },
                ...prev
            ]);

            Swal.fire({
                title: 'Application Submitted!',
                text: `Your application for ${appliedPosition} in ${targetRegion} has been recorded in the TIMON Applications executive pool.`,
                icon: 'success',
                confirmButtonText: 'View Receipt',
                confirmButtonColor: 'var(--color-brand-800)',
                customClass: {
                    popup: 'rounded-3xl border-2 border-brand-800'
                }
            });
        } catch (err) {
            console.error('[Submit Error]:', err);
            Swal.fire({
                title: 'Submission Failed',
                text: err.message,
                icon: 'error',
                confirmButtonColor: 'var(--color-brand-800)'
            });
        } finally {
            setSubmitting(false);
        }
    };

    const showForm = Boolean(applicationId) || (!windowLoading && intakeWindow.isOpen && !submittedApplication);
    const applicantName = [personalData.first_name, personalData.middle_name, personalData.surname].filter(Boolean).join(' ');
    const positionTitle = EXECUTIVE_POSITIONS.find(p => p.code === appliedPosition)?.title || appliedPosition;
    const submittedAt = existingSubmission?.submission_timestamp;

    return (
        <PageTransition>
            <div className="min-h-screen bg-transparent text-brand-800 relative overflow-x-hidden lg:h-screen lg:flex lg:flex-col lg:overflow-hidden">
                {showForm && (
                    <MobileDrawer heading="Application Sections" tabs={tabs} tab={activeTab} setTab={handleTabChange} isTabCompleted={isTabCompleted} isMobileMenuOpen={isMobileMenuOpen} setIsMobileMenuOpen={setIsMobileMenuOpen} />
                )}

                <ApplicationHeader
                    title={applicantName || 'TIMON Applications'}
                    subtitle={positionTitle ? [positionTitle, targetRegion].filter(Boolean).join(' - ') : 'No position selected'}
                    meta={submittedAt ? `TIMON Application • Submitted ${new Date(submittedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}` : 'TIMON Application'}
                    badge={isReadOnly ? 'Submitted' : null}
                    completeness={showForm && !applicationId ? completeness : null}
                    onBack={() => navigate(-1)}
                    onSignOut={user ? logout : null}
                />

                {!showForm ? (
                    <main className="flex-1 w-full overflow-y-auto p-4 sm:p-6">
                        <div className="max-w-[1100px] w-full mx-auto">
                            {windowLoading ? (
                                <div className="bg-white border-2 border-slate-200 rounded-card p-12 text-center shadow-sm">
                                    <FiLoader className="animate-spin text-brand-800 mx-auto mb-4" size={36} />
                                    <h3 className="text-sm font-black uppercase tracking-wider text-slate-500">Checking Application Window Status...</h3>
                                </div>
                            ) : !intakeWindow.isOpen ? (
                                /* Closed Window State */
                                <div className="bg-white border-2 border-rose-200 rounded-card p-8 md:p-12 text-center space-y-6 shadow-sm">
                                    <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto shadow-sm">
                                        <FiLock size={32} />
                                    </div>
                                    <div className="space-y-2 max-w-lg mx-auto">
                                        <span className="text-xs font-black uppercase tracking-widest text-rose-600 bg-rose-50 px-3 py-1 rounded-full">
                                            Intake Window Closed
                                        </span>
                                        <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                                            TIMON Applications Are Currently Closed
                                        </h2>
                                        <p className="text-sm font-medium text-slate-500 leading-relaxed">
                                            {intakeWindow.message || 'The application window for Third Level Executive designations is not currently accepting submissions. Please check back during scheduled intake periods.'}
                                        </p>
                                    </div>

                                    {intakeWindow.intake_start_date && (
                                        <div className="inline-flex items-center gap-2 px-4 py-2 bg-slate-50 rounded-xl border border-slate-200 text-xs font-bold text-slate-600">
                                            <FiClock size={14} className="text-slate-400" />
                                            <span>Scheduled Window: {new Date(intakeWindow.intake_start_date).toLocaleDateString()} — {intakeWindow.intake_end_date ? new Date(intakeWindow.intake_end_date).toLocaleDateString() : 'TBA'}</span>
                                        </div>
                                    )}

                                    <div>
                                        <button
                                            onClick={() => navigate('/')}
                                            className="px-6 py-3 bg-brand-800 text-white font-black text-xs uppercase tracking-widest rounded-xl hover:bg-blue-900 transition-all shadow-sm"
                                        >
                                            Return to Nexus Gate
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                /* Submitted Receipt View */
                                <div className="bg-white border-2 border-emerald-300 rounded-card p-8 md:p-12 text-center space-y-6 shadow-md">
                                    <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
                                        <FiCheckCircle size={36} />
                                    </div>
                                    <div className="space-y-2 max-w-lg mx-auto">
                                        <span className="text-xs font-black uppercase tracking-widest text-emerald-700 bg-emerald-100 px-3 py-1 rounded-full">
                                            Application Confirmed
                                        </span>
                                        <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                                            TIMON Application Recorded
                                        </h2>
                                        <p className="text-sm font-medium text-slate-600 leading-relaxed">
                                            Your executive application dossier has been submitted for review under the Records Management division.
                                        </p>
                                    </div>

                                    {/* Summary Receipt Box */}
                                    <div className="max-w-md mx-auto p-5 rounded-2xl bg-slate-50 border border-slate-200 text-left space-y-3">
                                        <div className="flex justify-between items-center text-xs">
                                            <span className="text-slate-500 font-semibold">Candidate:</span>
                                            <span className="font-bold text-slate-800">{submittedApplication.candidate_name}</span>
                                        </div>
                                        <div className="flex justify-between items-center text-xs">
                                            <span className="text-slate-500 font-semibold">Designation:</span>
                                            <span className="font-bold text-brand-800">{submittedApplication.applied_position}</span>
                                        </div>
                                        <div className="flex justify-between items-center text-xs">
                                            <span className="text-slate-500 font-semibold">Target Region:</span>
                                            <span className="font-bold text-slate-800">{submittedApplication.target_region}</span>
                                        </div>
                                        <div className="flex justify-between items-center text-xs">
                                            <span className="text-slate-500 font-semibold">Timestamp:</span>
                                            <span className="font-mono text-slate-700">
                                                {new Date(submittedApplication.submission_timestamp).toLocaleString()}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex justify-center gap-3 pt-2">
                                        <button
                                            onClick={() => setSubmittedApplication(null)}
                                            className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-xs uppercase tracking-widest rounded-xl transition-all"
                                        >
                                            Submit Another Application
                                        </button>
                                        <button
                                            onClick={() => navigate('/')}
                                            className="px-6 py-3 bg-brand-800 text-white font-black text-xs uppercase tracking-widest rounded-xl hover:bg-blue-900 transition-all shadow-sm"
                                        >
                                            Done
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </main>
                ) : (
                    <div className="w-full flex-1 flex flex-row min-h-0 lg:overflow-hidden">
                        <Sidebar heading="Application Sections" tabs={tabs} tab={activeTab} setTab={handleTabChange} isTabCompleted={isTabCompleted} />

                        <main className="flex-1 flex flex-col min-w-0">
                            <MobileToggleBar tabs={tabs} tab={activeTab} setTab={handleTabChange} isTabCompleted={isTabCompleted} setIsMobileMenuOpen={setIsMobileMenuOpen} />

                            <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
                                <div ref={scrollAreaRef} className="flex-1 overflow-y-auto p-4 sm:p-6 pb-32 lg:pb-6">
                                    <div className="max-w-[1400px] w-full mx-auto space-y-6">
                                        {/* Intake Window Active Notification Bar */}
                                        {!applicationId && <div className="flex items-center justify-between p-4 bg-emerald-50 rounded-lg border border-emerald-200">
                                            <div className="flex items-center gap-3">
                                                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
                                                <span className="text-[13px] font-black uppercase tracking-wider text-emerald-900">
                                                    Active Intake Window
                                                </span>
                                                {intakeWindow.intake_end_date && (
                                                    <span className="text-[13px] font-medium text-emerald-700 hidden sm:inline">
                                                        • Closes: {new Date(intakeWindow.intake_end_date).toLocaleDateString()}
                                                    </span>
                                                )}
                                            </div>
                                            <span className="text-[13px] font-bold text-emerald-700 bg-white/70 px-3 py-1 rounded-full border border-emerald-200">
                                                Third Level Executive
                                            </span>
                                        </div>}

                                        {isReadOnly && (
                                            <div role="status" className="flex items-start gap-3 p-5 bg-blue-50 rounded-lg border-2 border-brand-800/30">
                                                <FiLock className="text-brand-800 mt-0.5 shrink-0" size={20} />
                                                <div className="space-y-1">
                                                    <h4 className="text-sm font-black text-brand-800 uppercase tracking-wide">Application Submitted — Read-Only</h4>
                                                    <p className="text-[13px] font-semibold text-slate-600 leading-relaxed">
                                                        You have already submitted an application for the current active period
                                                        {existingSubmission?.submission_timestamp ? ` on ${new Date(existingSubmission.submission_timestamp).toLocaleString()}` : ''}.
                                                        Your answers and documents are shown below and can no longer be edited.
                                                    </p>
                                                </div>
                                            </div>
                                        )}

                                        {/* Unauthenticated User Warning / Gate Banner */}
                                        {!user && (
                                            <div className="p-6 rounded-lg bg-amber-50 border-2 border-amber-200 space-y-3">
                                                <div className="flex items-center gap-2">
                                                    <FiAlertTriangle className="text-amber-600" size={20} />
                                                    <h4 className="text-sm font-black text-amber-900 uppercase tracking-wide">
                                                        Applicant Authentication Required
                                                    </h4>
                                                </div>
                                                <p className="text-[13px] font-semibold text-amber-800 leading-relaxed">
                                                    You must sign in or register an applicant account before completing and submitting your TIMON executive application.
                                                </p>
                                                <div className="flex flex-wrap gap-3 pt-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => navigate('/login?returnUrl=%2Ftimon-applications&redirect=%2Ftimon-applications', { state: { redirectTo: '/timon-applications', returnUrl: '/timon-applications', portal: 'applicant' } })}
                                                        className="px-5 py-2.5 bg-brand-800 text-white font-black text-[13px] uppercase tracking-wider rounded-lg hover:bg-blue-900 transition-all shadow-sm flex items-center gap-2"
                                                    >
                                                        <FiLogIn size={14} /> Sign In
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => navigate('/register?returnUrl=%2Ftimon-applications&redirect=%2Ftimon-applications', { state: { redirectTo: '/timon-applications', returnUrl: '/timon-applications', role: 'Third Level Applicant' } })}
                                                        className="px-5 py-2.5 bg-white border-2 border-brand-800 text-brand-800 font-black text-[13px] uppercase tracking-wider rounded-lg hover:bg-slate-50 transition-all flex items-center gap-2"
                                                    >
                                                        <FiUserPlus size={14} /> Register New Account
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {/* Tab 1: Profile & Designation */}
                                        {activeTab === 'profile' && (
                                            <div className="space-y-6">
                                                <FormErrorSummary errors={errors} />
                                                {/* Section 1: Executive Position & Target Region (Decoupled from database plantilla items) */}
                                                <fieldset disabled={isReadOnly} className="space-y-6 border-0 p-0 m-0 min-w-0">
                                                <ExecutivePositionSection
                                                    fieldErrors={errors}
                                                    appliedPosition={appliedPosition}
                                                    setAppliedPosition={setAppliedPosition}
                                                    targetRegion={targetRegion}
                                                    setTargetRegion={setTargetRegion}
                                                    duplicateError={duplicatePositionRegionError}
                                                />

                                                {/* Section 2: Personal Details & Current Employment */}
                                                <PersonalEmploymentSection
                                                    fieldErrors={errors}
                                                    personalData={personalData}
                                                    setPersonalData={setPersonalData}
                                                />

                                                {/* Section 3: Third Level Designation & OIC Assignment */}
                                                <DesignationOICSection
                                                    fieldErrors={errors}
                                                    designationData={designationData}
                                                    setDesignationData={setDesignationData}
                                                />
                                                </fieldset>
                                            </div>
                                        )}

                                        {/* Tab 2: Questionnaire */}
                                        {activeTab === 'questionnaire' && (
                                            <div className="space-y-6">
                                                <fieldset disabled={isReadOnly} className="space-y-6 border-0 p-0 m-0 min-w-0">
                                                {/* Section 4: Examination & CES Eligibilities */}
                                                <EligibilitiesSection
                                                    eligibilityData={eligibilityData}
                                                    setEligibilityData={setEligibilityData}
                                                />
                                                </fieldset>

                                                {/* Section 6: Statutory Civil Service Background Disclosures */}
                                                <StatutoryDeclarationsSection
                                                    statutoryData={statutoryData}
                                                    setStatutoryData={setStatutoryData}
                                                    readOnly={isReadOnly}
                                                >
                                                    {needsCaseDocuments && (
                                                        <TwelveDocumentsSection
                                                            onlyDoc={CASE_DOCUMENTS}
                                                            documents={documents}
                                                            setDocuments={setDocuments}
                                                            uploadingDoc={uploadingDoc}
                                                            setUploadingDoc={setUploadingDoc}
                                                            readOnly={isReadOnly}
                                                        />
                                                    )}
                                                </StatutoryDeclarationsSection>
                                            </div>
                                        )}

                                        {/* Tab 3: Document Uploads */}
                                        {activeTab === 'documents' && (
                                            <div className="space-y-6">
                                                {/* Section 5: Required Document Attachments */}
                                                <TwelveDocumentsSection
                                                    documents={documents}
                                                    setDocuments={setDocuments}
                                                    uploadingDoc={uploadingDoc}
                                                    setUploadingDoc={setUploadingDoc}
                                                    readOnly={isReadOnly}
                                                    isExternal={isExternal}
                                                    applicationId={applicationId || submittedApplication?.id || null}
                                                    applicantProfile={{
                                                        header: profileHeader,
                                                        formData: { personalData, designationData, eligibilityData },
                                                        outdated: profileOutdated,
                                                        onSaved: setProfileAnswers
                                                    }}
                                                />

                                                {!isReadOnly && (
                                                    <p className="text-[13px] font-semibold text-slate-500">
                                                        By submitting, you certify under oath that all responses and attached credentials are true, correct, and complete.
                                                    </p>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <ApplicationActionBar
                                    step={tabs.findIndex(t => t.id === activeTab) + 1}
                                    totalSteps={tabs.length}
                                    onPrev={handlePrev}
                                    onNext={handleNext}
                                    canSubmit={!isReadOnly}
                                    submitting={submitting}
                                />
                            </form>
                        </main>
                    </div>
                )}
            </div>
        </PageTransition>
    );
};

export default AllVacancies;

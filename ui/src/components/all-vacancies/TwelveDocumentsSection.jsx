import React from 'react';
import { FileText as FiFileText, CloudArrowUp as FiUploadCloud, Check as FiCheck, PencilSimple as FiEdit, Trash as FiTrash2, ArrowSquareOut as FiExternalLink, Info as FiInfo, SpinnerGap as FiLoader } from '@phosphor-icons/react';
import Swal from 'sweetalert2';
import { REQUIRED_DOCUMENTS, getDocumentParts, getMaxFileMb, isCardComplete, isDocumentComplete, isPdfAttachment, isSlideAttachment, isWordAttachment } from './constants';
import { apiUrl } from '../../utils/api';
import { deleteLocalDocument, getLocalDocument, getLocalDocumentPreview, isLocalBinaryId } from '../../utils/localDocumentStore';
import DocumentPreviewModal from '../DocumentPreviewModal.jsx';
import ApplicantProfileEditor from './ApplicantProfileEditor.jsx';
import { useAuth } from '../../context/AuthContext';

// Stored files have a UUID binary id; the viewer link is only shown for those.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const WORD_MIMES = new Set([
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
]);

const toAttachmentList = (val) => (Array.isArray(val) ? val.filter(Boolean) : val ? [val] : []);

const TwelveDocumentsSection = ({
    documents,
    setDocuments,
    uploadingDoc,
    setUploadingDoc,
    readOnly = false,
    isExternal = false,
    applicationId = null,
    applicantProfile = null, // { header, formData, outdated, onSaved }: fills in the generated document.
    onlyDoc = null // Renders just this document's upload box instead of the whole section.
}) => {
    const { token } = useAuth();
    const [restoringDoc, setRestoringDoc] = React.useState({});
    const [restoringAll, setRestoringAll] = React.useState(false);
    const [previewDoc, setPreviewDoc] = React.useState(null);
    const [profileOpen, setProfileOpen] = React.useState(false);
    // Resolves to true once the file is stored.
    const handleFileChange = async (docConfig, file) => {
        if (!file) return;

        const maxFileMb = getMaxFileMb(docConfig);
        if (file.size > maxFileMb * 1024 * 1024) {
            Swal.fire({
                icon: 'warning',
                title: 'File Too Large',
                text: `${docConfig.label} exceeds the maximum allowed size of ${maxFileMb} MB.`,
                confirmButtonColor: 'var(--color-brand-800)'
            });
            return;
        }

        const isImgFile = file.type.startsWith('image/') || /\.(jpg|jpeg|png|webp)$/i.test(file.name);
        const isWordFile = WORD_MIMES.has(file.type) || /\.(doc|docx)$/i.test(file.name);
        const isSlideFile = Boolean(docConfig.generated) && /\.pptx$/i.test(file.name);
        const isPdfFile = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

        // Type check
        if (docConfig.isImage) {
            if (!isImgFile) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Invalid File Type',
                    text: `${docConfig.label} must be an image file (JPG, PNG, or WebP).`,
                    confirmButtonColor: 'var(--color-brand-800)'
                });
                return;
            }
        } else if (docConfig.isPdf && docConfig.isWord) {
            if (!isPdfFile && !isWordFile && !isSlideFile) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Invalid File Type',
                    text: `${docConfig.label} must be a PDF (.pdf) or Word (.doc/.docx) file.`,
                    confirmButtonColor: 'var(--color-brand-800)'
                });
                return;
            }
        } else if (docConfig.isWord) {
            if (!isWordFile) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Invalid File Type',
                    text: `${docConfig.label} must be a Word document (.doc or .docx only).`,
                    confirmButtonColor: 'var(--color-brand-800)'
                });
                return;
            }
        } else {
            if (!isPdfFile) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Invalid File Type',
                    text: `${docConfig.label} must be a PDF file (.pdf only).`,
                    confirmButtonColor: 'var(--color-brand-800)'
                });
                return;
            }
        }

        setUploadingDoc(prev => ({ ...prev, [docConfig.key]: true }));

        try {
            const body = new FormData();
            body.append('doc_type', docConfig.key);
            body.append('file', file);
            const response = await fetch(apiUrl('/api/pooling/documents'), {
                method: 'POST', headers: { Authorization: `Bearer ${token}` }, body
            });
            const result = await response.json();
            if (!response.ok || !result.success) throw new Error(result.error || 'Could not upload the document.');
            const fallbackMime = isImgFile
                ? 'image/jpeg'
                : isWordFile
                    ? (/\.doc$/i.test(file.name) ? 'application/msword' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
                    : 'application/pdf';
            const fileData = {
                key: docConfig.key,
                doc_type: docConfig.key,
                ...(docConfig.parentKey ? { parent_doc_type: docConfig.parentKey } : {}),
                label: docConfig.label,
                file_name: file.name,
                mime_type: file.type || fallbackMime,
                size_bytes: result.data.size_bytes,
                binary_id: result.data.binary_id,
                uploaded_at: result.data.uploaded_at
            };

            if (docConfig.multiple) {
                setDocuments(prev => {
                    const existing = toAttachmentList(prev[docConfig.key]);
                    if (docConfig.maxFiles) {
                        // The server returns the same id for identical files, so re-adding one replaces it.
                        return {
                            ...prev,
                            [docConfig.key]: [...existing.filter(item => item.binary_id !== fileData.binary_id), fileData]
                        };
                    }
                    const incomingIsWord = isWordAttachment(fileData);
                    const incomingIsPdf = isPdfAttachment(fileData);
                    const incomingIsSlide = isSlideAttachment(fileData);
                    const filtered = existing.filter(item => {
                        if (incomingIsWord && isWordAttachment(item)) return false;
                        if (incomingIsPdf && isPdfAttachment(item)) return false;
                        if (incomingIsSlide && isSlideAttachment(item)) return false;
                        return true;
                    });
                    return {
                        ...prev,
                        [docConfig.key]: [...filtered, fileData]
                    };
                });
            } else {
                setDocuments(prev => ({
                    ...prev,
                    [docConfig.key]: fileData
                }));
            }

            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'success',
                title: `${file.name} uploaded.`,
                showConfirmButton: false,
                timer: 2000
            });
            return true;
        } catch (err) {
            console.error('[Document Upload Error]:', err);
            Swal.fire({
                icon: 'error',
                title: 'Upload Failed',
                text: err.message || 'Could not attach the document. Please try again.',
                confirmButtonColor: 'var(--color-brand-800)'
            });
        } finally {
            setUploadingDoc(prev => ({ ...prev, [docConfig.key]: false }));
        }
    };

    // Stores the generated files; the saved answers count only when every file was stored.
    const handleProfileSave = async (docConfig, files, answers) => {
        applicantProfile.onSaved(null);
        for (const file of files) {
            if (!(await handleFileChange(docConfig, file))) return false;
        }
        applicantProfile.onSaved(answers);
        return true;
    };

    const handleFilesChange = async (docConfig, fileList) => {
        const files = Array.from(fileList || []);
        if (docConfig.maxFiles) {
            const remaining = docConfig.maxFiles - toAttachmentList(documents[docConfig.key]).length;
            if (files.length > remaining) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Too Many Files',
                    text: `${docConfig.label} accepts up to ${docConfig.maxFiles} files. You can add ${remaining} more.`,
                    confirmButtonColor: 'var(--color-brand-800)'
                });
                return;
            }
        }
        for (const file of files) {
            await handleFileChange(docConfig, file);
        }
    };

    const handleViewLocal = async (attached, docLabel) => {
        const localPreview = await getLocalDocumentPreview(attached.binary_id);
        if (!localPreview) {
            Swal.fire({
                icon: 'info',
                title: 'File Not Available',
                text: 'This document is not stored on this device or browser, so it cannot be opened here.',
                confirmButtonColor: 'var(--color-brand-800)'
            });
            return;
        }
        setPreviewDoc({
            ...localPreview,
            title: docLabel || attached.file_name || 'Document Preview',
            fileName: attached.file_name || localPreview.fileName,
        });
    };

    const handleRemove = (docKey, targetBinaryId = null) => {
        const current = documents[docKey];
        if (Array.isArray(current) && targetBinaryId !== null) {
            if (isLocalBinaryId(targetBinaryId)) deleteLocalDocument(targetBinaryId).catch(() => {});
            const remaining = current.filter(item => item?.binary_id !== targetBinaryId);
            setDocuments(prev => ({
                ...prev,
                [docKey]: remaining.length > 0 ? remaining : null
            }));
            return;
        }
        const removedId = current?.binary_id;
        if (isLocalBinaryId(removedId)) deleteLocalDocument(removedId).catch(() => {});
        setDocuments(prev => ({
            ...prev,
            [docKey]: null
        }));
    };

    const uploadLegacyDocument = async (docConfig, attached) => {
        const file = await getLocalDocument(attached.binary_id).catch(() => null);
        if (!file) return { ok: false, reason: 'missing' };
        const body = new FormData();
        body.append('file', file, attached.file_name || file.name);
        const response = await fetch(apiUrl(`/api/pooling/history/${applicationId}/documents/${encodeURIComponent(docConfig.key)}`), {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
            body
        });
        const result = await response.json();
        if (!response.ok || !result.success) throw new Error(result.error || 'Could not restore the document.');
        setDocuments(prev => {
            const cur = prev[docConfig.key];
            if (Array.isArray(cur)) {
                return {
                    ...prev,
                    [docConfig.key]: cur.map(item =>
                        item?.binary_id === attached.binary_id ? { ...item, ...result.data } : item
                    )
                };
            }
            return { ...prev, [docConfig.key]: { ...cur, ...result.data } };
        });
        return { ok: true };
    };

    const handleRestoreToServer = async (docConfig, attached) => {
        if (!applicationId) return;
        setRestoringDoc(prev => ({ ...prev, [docConfig.key]: true }));
        try {
            const outcome = await uploadLegacyDocument(docConfig, attached);
            if (!outcome.ok) {
                Swal.fire({
                    icon: 'info',
                    title: 'File Not On This Device',
                    text: 'This document was kept in the browser where it was uploaded. Open this application there to restore it for administrators.',
                    confirmButtonColor: 'var(--color-brand-800)'
                });
                return;
            }
            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'success',
                title: 'Document restored for administrators.',
                showConfirmButton: false,
                timer: 2500
            });
        } catch (err) {
            Swal.fire({
                icon: 'error',
                title: 'Restore Failed',
                text: err.message || 'Could not restore the document. Please try again.',
                confirmButtonColor: 'var(--color-brand-800)'
            });
        } finally {
            setRestoringDoc(prev => ({ ...prev, [docConfig.key]: false }));
        }
    };

    const handleRestoreAll = async () => {
        if (!applicationId || restoringAll) return;
        const pending = REQUIRED_DOCUMENTS
            .flatMap(config => toAttachmentList(documents[config.key]).map(attached => ({ config, attached })))
            .filter(({ attached }) => attached && isLocalBinaryId(attached.binary_id));
        setRestoringAll(true);
        setRestoringDoc(Object.fromEntries(pending.map(({ config }) => [config.key, true])));
        let restored = 0;
        let missing = 0;
        const failed = [];
        try {
            for (const { config, attached } of pending) {
                try {
                    const outcome = await uploadLegacyDocument(config, attached);
                    if (outcome.ok) restored += 1;
                    else missing += 1;
                } catch (err) {
                    failed.push(`${config.label}: ${err.message}`);
                }
            }
        } finally {
            setRestoringAll(false);
            setRestoringDoc({});
        }
        const lines = [`${restored} restored`, `${missing} not on this device`];
        if (failed.length) lines.push(`${failed.length} failed`);
        Swal.fire({
            icon: failed.length ? 'warning' : restored > 0 ? 'success' : 'info',
            title: restored > 0 ? 'Documents Restored' : 'No Document Restored',
            html: `<p>${lines.join(' • ')}</p>${missing ? '<p style="margin-top:8px">Files kept on another device cannot be restored here. Open this application in the browser used to submit it.</p>' : ''}${failed.length ? `<p style="margin-top:8px">${failed.map(line => line.replace(/[<>&]/g, '')).join('<br>')}</p>` : ''}`,
            confirmButtonColor: 'var(--color-brand-800)'
        });
    };

    const legacyCount = Object.values(documents)
        .flatMap(toAttachmentList)
        .filter(d => d && isLocalBinaryId(d.binary_id)).length;

    // Legacy submissions kept their files in this browser. Upload them automatically the first time
    // the applicant opens the submission, so administrators can preview the documents.
    const autoRestoreRef = React.useRef('');
    const documentsRef = React.useRef(documents);
    documentsRef.current = documents;
    React.useEffect(() => {
        if (onlyDoc || !readOnly || !applicationId || autoRestoreRef.current === String(applicationId)) return;
        const pending = REQUIRED_DOCUMENTS
            .flatMap(config => toAttachmentList(documentsRef.current[config.key]).map(attached => ({ config, attached })))
            .filter(({ attached }) => attached && isLocalBinaryId(attached.binary_id));
        if (pending.length === 0) return;
        autoRestoreRef.current = String(applicationId);
        (async () => {
            setRestoringAll(true);
            let restored = 0;
            for (const { config, attached } of pending) {
                try {
                    const outcome = await uploadLegacyDocument(config, attached);
                    if (outcome.ok) restored += 1;
                } catch {
                    // Leave the document as browser-only; the manual button can retry.
                }
            }
            setRestoringAll(false);
            if (restored > 0) {
                Swal.fire({
                    toast: true,
                    position: 'top-end',
                    icon: 'success',
                    title: `${restored} document(s) uploaded for administrators.`,
                    showConfirmButton: false,
                    timer: 3500
                });
            }
        })();
    }, [readOnly, applicationId, legacyCount]);

    // Attached files plus the upload button for one document, or for one part of a card.
    const renderFiles = (doc) => {
        const attachedList = toAttachmentList(documents[doc.key]);
        const isUploading = Boolean(uploadingDoc[doc.key]);
        const hasPdf = attachedList.some(isPdfAttachment);
        const hasWord = attachedList.some(isWordAttachment);
        const attachButtonLabel = doc.multiple && doc.isPdf && doc.isWord
            ? (hasPdf && !hasWord
                ? 'Attach Word (.doc/.docx) — Required'
                : hasWord && !hasPdf
                ? 'Attach PDF (.pdf) — Required'
                : 'Attach PDF & Word (.doc/.docx)')
            : doc.maxFiles
            ? (attachedList.length === 0
                ? 'Attach PDF'
                : `Add another PDF (${attachedList.length} of ${doc.maxFiles})`)
            : `Attach ${doc.isImage ? 'Image' : doc.isWord ? 'Word (.doc/.docx)' : 'PDF'}`;

        return (
            <div className="mt-3 flex flex-col gap-2">
                {attachedList.map((attached, idx) => (
                    <div
                        key={attached.binary_id || `${attached.file_name}-${idx}`}
                        className="p-2.5 rounded-card bg-white border border-emerald-200 flex items-center justify-between gap-2"
                    >
                        <div className="flex items-center gap-2 min-w-0">
                            <FiFileText size={16} className="text-emerald-600 shrink-0" />
                            <span className="text-[13px] font-mono font-bold text-slate-800 truncate" title={attached.file_name}>
                                {attached.file_name}
                            </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                            {isLocalBinaryId(attached.binary_id) && (
                                <button
                                    type="button"
                                    onClick={() => handleViewLocal(attached, doc.label)}
                                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[13px] font-bold transition-all cursor-pointer"
                                    title="View document (stored in this browser)"
                                >
                                    <FiExternalLink size={13} />
                                </button>
                            )}
                            {readOnly && applicationId && isLocalBinaryId(attached.binary_id) && (
                                <button
                                    type="button"
                                    onClick={() => handleRestoreToServer(doc, attached)}
                                    disabled={Boolean(restoringDoc[doc.key])}
                                    className="p-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800 text-[13px] font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                    title="Restore to server so administrators can preview it"
                                >
                                    {restoringDoc[doc.key] ? <FiLoader size={13} className="animate-spin" /> : <FiUploadCloud size={13} />}
                                </button>
                            )}
                            {attached.binary_id && !isLocalBinaryId(attached.binary_id) && (!readOnly || UUID_RE.test(attached.binary_id)) && (
                                <button
                                    type="button"
                                    onClick={() => setPreviewDoc({
                                        url: apiUrl(`/api/binary/${attached.binary_id}`),
                                        title: doc.label || attached.file_name || 'Document Preview',
                                        fileName: attached.file_name,
                                    })}
                                    className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[13px] font-bold transition-all cursor-pointer"
                                    title={readOnly ? 'View / download document' : 'View Document'}
                                >
                                    <FiExternalLink size={13} />
                                </button>
                            )}
                            {!readOnly && !doc.generated && (
                                <button
                                    type="button"
                                    onClick={() => handleRemove(doc.key, attached.binary_id)}
                                    className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-[13px] transition-all"
                                    title="Remove document"
                                >
                                    <FiTrash2 size={13} />
                                </button>
                            )}
                        </div>
                    </div>
                ))}

                {readOnly ? (
                    attachedList.length === 0 && (
                        <div className="px-3 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-[13px] font-bold uppercase tracking-wider text-slate-400 text-center">
                            No document submitted
                        </div>
                    )
                ) : doc.generated ? (
                    <>
                        {attachedList.length > 0 && applicantProfile.outdated && (
                            <p role="status" className="rounded-md border border-warning-200 bg-warning-50 px-3 py-2 text-[13px] font-semibold text-warning-700">
                                These files need to be updated. Open the profile and save it again.
                            </p>
                        )}
                        <button
                            type="button"
                            onClick={() => setProfileOpen(true)}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-800 px-4 py-3 text-[13px] font-black uppercase tracking-wider text-white hover:opacity-95"
                        >
                            <FiEdit size={16} />
                            {attachedList.length > 0 ? 'Edit Applicant Profile' : 'Fill in Applicant Profile'}
                        </button>
                        {profileOpen && (
                            <ApplicantProfileEditor
                                header={applicantProfile.header}
                                formData={applicantProfile.formData}
                                isExternal={isExternal}
                                onSave={(files, answers) => handleProfileSave(doc, files, answers)}
                                onClose={() => setProfileOpen(false)}
                            />
                        )}
                    </>
                ) : (
                    (attachedList.length === 0 || (doc.multiple && !isDocumentComplete(doc, documents[doc.key])) || attachedList.length < doc.maxFiles) && (
                        <div>
                            <label className={`w-full flex items-center justify-center px-3 text-center ${attachedList.length === 0 ? 'h-28 flex-col gap-1' : 'gap-2 py-2.5'} rounded-lg border-2 border-dashed text-[13px] font-bold uppercase tracking-wider cursor-pointer transition-all ${
                                isUploading
                                    ? 'bg-slate-100 border-slate-300 text-slate-400 cursor-not-allowed'
                                    : 'bg-white hover:bg-blue-50/50 border-slate-300 hover:border-brand-800 text-slate-600 hover:text-brand-800'
                            }`}>
                                {isUploading ? (
                                    <>
                                        <FiLoader className="animate-spin text-brand-800" size={14} />
                                        <span>Attaching...</span>
                                    </>
                                ) : (
                                    <>
                                        <FiUploadCloud size={attachedList.length === 0 ? 24 : 15} />
                                        <span>{attachButtonLabel}</span>
                                        {attachedList.length === 0 && (
                                            <span className="text-[13px] font-medium normal-case tracking-normal text-slate-500">
                                                {doc.maxFiles ? `Up to ${doc.maxFiles} files, ${getMaxFileMb(doc)} MB each` : `Maximum ${getMaxFileMb(doc)} MB per file`}
                                            </span>
                                        )}
                                    </>
                                )}
                                <input
                                    type="file"
                                    accept={doc.accept}
                                    multiple={Boolean(doc.multiple)}
                                    disabled={isUploading}
                                    onChange={(e) => {
                                        if (e.target.files && e.target.files.length > 0) {
                                            handleFilesChange(doc, e.target.files);
                                            e.target.value = '';
                                        }
                                    }}
                                    className="hidden"
                                />
                            </label>
                        </div>
                    )
                )}
            </div>
        );
    };

    if (onlyDoc) {
        return (
            <div className="p-4 rounded-lg border-2 border-slate-200 bg-white">
                <p className="text-[15px] font-bold text-slate-700 leading-relaxed">
                    {onlyDoc.label} <span className="text-rose-500">*</span>
                </p>
                {!readOnly && (
                    <p className="text-[13px] text-slate-500 font-medium leading-snug mt-1">
                        Required because you answered "Yes" to at least one question above (PDF only).
                    </p>
                )}
                {renderFiles(onlyDoc)}
                <DocumentPreviewModal preview={previewDoc} onClose={() => setPreviewDoc(null)} />
            </div>
        );
    }

    return (
        <div className="bg-white border-2 border-brand-800 rounded-lg p-5 lg:p-6 space-y-6 shadow-none">
            <div className="border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                    <FiFileText size={20} className="text-brand-800" />
                    <h3 className="text-[15px] font-black text-brand-800 uppercase tracking-[0.05em]">
                        5. Thirteen (13) Required Document Attachments
                    </h3>
                </div>
                <p className="text-[13px] font-semibold text-slate-500 mt-1">
                    Upload official documentary credentials in accordance with DepEd executive selection guidelines.
                </p>
            </div>

            {readOnly && applicationId && legacyCount > 0 && (
                <div role="status" className="p-4 rounded-lg bg-amber-50 border border-amber-300 flex flex-col sm:flex-row sm:items-center gap-3">
                    <FiInfo size={18} className="text-amber-700 mt-0.5 shrink-0" />
                    <div className="flex-1 text-[13px] text-amber-900 space-y-1">
                        <p className="font-bold">{legacyCount} document(s) are stored only in this browser.</p>
                        <p className="leading-relaxed">
                            Restore them to make them viewable by administrators. This only works in the browser where the files were uploaded.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={handleRestoreAll}
                        disabled={restoringAll}
                        className="shrink-0 inline-flex items-center justify-center gap-2 rounded-lg bg-amber-600 px-4 py-2.5 text-[13px] font-black uppercase tracking-wider text-white hover:bg-amber-700 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        {restoringAll ? <FiLoader size={14} className="animate-spin" /> : <FiUploadCloud size={14} />}
                        <span>{restoringAll ? 'Restoring...' : 'Restore all'}</span>
                    </button>
                </div>
            )}

            {/* Instruction & Template Link Box */}
            <div className="p-4 rounded-lg bg-blue-50/70 border border-blue-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                    <FiInfo size={18} className="text-blue-700 mt-0.5 shrink-0" />
                    <div className="text-[13px] text-blue-900 space-y-0.5">
                        <p className="font-bold">DepEd Documentary Submission Rules</p>
                        <p className="text-blue-800 leading-relaxed">
                            ID Picture (item 10) must be an image file (JPG/PNG/WebP), Accomplished Applicant Profile (item 11) is filled in here and needs no upload, and all other documents must be in PDF format (maximum 10 MB per file, or 100 MB per file for items 5 and 12).
                        </p>
                    </div>
                </div>
                <a
                    href="https://tinyurl.com/3rdLevelForms"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand-800 text-gold hover:bg-blue-900 text-[13px] font-black uppercase tracking-wider shrink-0 shadow-sm transition-all active:scale-95"
                >
                    <span>Download Templates</span>
                    <FiExternalLink size={13} />
                </a>
            </div>

            {/* Documents Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {REQUIRED_DOCUMENTS.map((doc) => {
                    const attachedList = toAttachmentList(documents[doc.key]);
                    const isComplete = doc.required
                        ? isCardComplete(doc, documents, isExternal) && !(doc.generated && applicantProfile?.outdated)
                        : attachedList.length > 0;
                    // Older submissions hold their evaluation files under the card itself.
                    const parts = attachedList.length > 0 ? null : getDocumentParts(doc, isExternal);

                    const instructionParts = doc.templateUrl && doc.instruction.includes(doc.templateUrl)
                        ? doc.instruction.split(doc.templateUrl)
                        : null;

                    return (
                        <div
                            key={doc.key}
                            className={`p-4 rounded-lg border-2 transition-all flex flex-col justify-between md:last:odd:col-span-2 ${
                                isComplete
                                    ? 'bg-emerald-50/40 border-emerald-300 shadow-xs'
                                    : doc.required
                                    ? 'bg-white border-slate-200 hover:border-slate-300'
                                    : 'bg-slate-50/50 border-slate-200/80'
                            }`}
                        >
                            <div>
                                <div className="flex items-start justify-between gap-2 mb-1.5">
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-[13px] font-black text-slate-800 uppercase tracking-tight">
                                                {doc.label}
                                            </span>
                                            {doc.required ? (
                                                <span className="text-rose-500 font-bold text-[13px]">*</span>
                                            ) : (
                                                <span className="text-[13px] px-1.5 py-0.5 bg-slate-200 text-slate-600 rounded font-black uppercase tracking-wider">
                                                    Optional
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-[13px] text-slate-500 font-medium leading-snug mt-1">
                                            {instructionParts ? (
                                                <>
                                                    {instructionParts[0]}
                                                    <a
                                                        href={doc.templateUrl}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="text-brand-800 underline font-bold hover:text-blue-900"
                                                    >
                                                        {doc.templateUrl}
                                                    </a>
                                                    {instructionParts[1]}
                                                </>
                                            ) : (
                                                parts ? `${parts[0].group}. ${doc.instruction}` : doc.instruction
                                            )}
                                        </p>
                                    </div>

                                    {isComplete && (
                                        <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                                            <FiCheck size={12} strokeWidth={3} />
                                        </span>
                                    )}
                                </div>
                            </div>

                            {parts ? (
                                <div className={`grid grid-cols-1 gap-x-4 ${parts.length > 1 ? 'sm:grid-cols-2' : ''}`}>
                                    {parts.map((part) => (
                                        <div key={part.key} className="mt-2">
                                            <p className={`text-[13px] font-semibold text-slate-700 leading-snug ${parts.length > 1 ? 'sm:min-h-9 md:max-lg:min-h-[54px]' : ''}`}>{part.label}</p>
                                            {renderFiles(part)}
                                        </div>
                                    ))}
                                </div>
                            ) : renderFiles(doc)}
                        </div>
                    );
                })}
            </div>
            <DocumentPreviewModal preview={previewDoc} onClose={() => setPreviewDoc(null)} />
        </div>
    );
};

export default TwelveDocumentsSection;


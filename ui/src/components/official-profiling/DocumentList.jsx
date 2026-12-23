import { FileText as FiFileText, CheckCircle as FiCheckCircle, UploadSimple as FiUpload, DownloadSimple as FiDownload, Eye as FiEye, SpinnerGap as FiLoader } from '@phosphor-icons/react';

const ACTION = 'inline-flex h-10 items-center justify-center gap-2 rounded-md border px-3.5 text-[14px] font-semibold transition-colors';
const SECONDARY = `${ACTION} border-slate-300 bg-white text-brand-800 hover:border-brand-700 hover:bg-brand-50`;

// Section title, "x of y uploaded" progress, and one row per document.
const DocumentList = ({ documents, handleDownloadDocument, handleFileUpload, handleViewDocument, isEditing, profile, title, uploadedFileNames, uploadingDocs }) => {
    const uploaded = documents.filter(({ id }) => profile[`${id}_binary_id`]).length;
    const complete = uploaded === documents.length;

    return (
        <div>
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 pb-4">
                <h4 className="text-[15px] font-bold text-brand-800">{title}</h4>
                <div className="flex items-center gap-3">
                    <div className="h-1.5 w-28 overflow-hidden rounded-full bg-brand-100" aria-hidden="true">
                        <div className={`h-full rounded-full transition-all duration-200 ${complete ? 'bg-success-600' : 'bg-brand-700'}`} style={{ width: `${(uploaded / documents.length) * 100}%` }} />
                    </div>
                    <span className={`text-[13px] font-semibold ${complete ? 'text-success-700' : 'text-slate-600'}`}>{uploaded} of {documents.length} uploaded</span>
                </div>
            </div>

            <ul className="divide-y divide-brand-100 border-t border-brand-100">
                {documents.map(({ id, label, note, accept }) => {
                    const binaryId = profile[`${id}_binary_id`];
                    const uploading = Boolean(uploadingDocs[id]);
                    const locked = !isEditing || uploading;
                    return (
                        <li key={id} className="flex flex-col gap-4 py-4 last:pb-0 lg:flex-row lg:items-center lg:justify-between">
                            <div className="flex min-w-0 items-start gap-3.5">
                                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md ${binaryId ? 'bg-success-50 text-success-700' : 'bg-brand-50 text-brand-700'}`}>
                                    {binaryId ? <FiCheckCircle size={22} /> : <FiFileText size={22} />}
                                </span>
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                                        <p className="text-[15px] font-semibold leading-snug text-heading">{label}</p>
                                        <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${binaryId ? 'bg-success-50 text-success-700' : 'bg-warning-50 text-warning-700'}`}>
                                            {binaryId ? 'Uploaded' : 'Required'}
                                        </span>
                                    </div>
                                    <p className="mt-0.5 truncate text-[13px] text-slate-600">{(binaryId && uploadedFileNames[id]) || note}</p>
                                </div>
                            </div>

                            <div className="flex shrink-0 flex-wrap gap-2 pl-[54px] lg:pl-0">
                                {binaryId && (
                                    <>
                                        <button type="button" onClick={() => handleViewDocument(binaryId, label)} aria-label={`View ${label}`} className={SECONDARY}>
                                            <FiEye size={16} /> View
                                        </button>
                                        <button type="button" onClick={() => handleDownloadDocument(binaryId, label)} aria-label={`Download ${label}`} className={SECONDARY}>
                                            <FiDownload size={16} /> Download
                                        </button>
                                    </>
                                )}
                                <label className={`${binaryId ? SECONDARY : `${ACTION} border-brand-700 bg-brand-700 text-white hover:bg-brand-800`} relative focus-within:ring-2 focus-within:ring-brand-400 focus-within:ring-offset-2 ${locked ? 'pointer-events-none opacity-50' : 'cursor-pointer'}`}>
                                    {uploading ? <FiLoader size={16} className="animate-spin" /> : <FiUpload size={16} />}
                                    {uploading ? 'Uploading...' : binaryId ? 'Replace' : 'Upload file'}
                                    <input
                                        type="file"
                                        accept={accept}
                                        disabled={locked}
                                        aria-label={`${binaryId ? 'Replace' : 'Upload'} ${label}`}
                                        onChange={(e) => {
                                            const file = e.target.files[0];
                                            if (file) handleFileUpload(file, id);
                                            e.target.value = '';
                                        }}
                                        className="sr-only"
                                    />
                                </label>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
};

export default DocumentList;

import { Info as FiInfo } from '@phosphor-icons/react';
import ApplyingSection from './ApplyingSection';
import DocumentList from './DocumentList';
import { APPLICATION_DOCUMENTS } from './applyingDocuments';

const PROFILE_DOCUMENTS = [
    { id: 'pds', label: 'Personal Data Sheet (PDS)', note: 'PDF or Word - properly signed & notarized', accept: '.pdf,.doc,.docx' },
    { id: 'service_records', label: 'Service Records', note: 'PDF - certified true copy', accept: '.pdf' },
];

const DocumentsTab = ({ certified, handleDownloadDocument, handleFileUpload, handleViewDocument, isEditing, profile, setP, tab, uploadedFileNames, uploadingDocs }) => {
  return (
    <>
                                                {tab === 'documents' && (
                                                    <div className="space-y-6">
                                                        <div className="flex items-start gap-4 p-6 bg-brand-50 rounded-lg border-2 border-blue-100">
                                                            <FiInfo className="text-brand-800 mt-1 shrink-0" size={18} />
                                                            <p className="text-[15px] font-bold text-brand-800 leading-relaxed">
                                                                Document uploads are processed by the Personnel Division. Files will be stored securely in the system once upload integration is completed. The reference IDs below track which documents have been linked to your profile.
                                                            </p>
                                                        </div>
                                                        <section className="rounded-lg border-2 border-brand-800 bg-white p-5 lg:p-6">
                                                            <DocumentList title="Profile documents" documents={PROFILE_DOCUMENTS} handleDownloadDocument={handleDownloadDocument} handleFileUpload={handleFileUpload} handleViewDocument={handleViewDocument} isEditing={isEditing} profile={profile} uploadedFileNames={uploadedFileNames} uploadingDocs={uploadingDocs} />
                                                        </section>
                                                        <ApplyingSection title="Application documents" documentNames="Work Experience Sheet (WES) and Curriculum Vitae (CV)" documents={APPLICATION_DOCUMENTS} setP={setP} handleDownloadDocument={handleDownloadDocument} handleFileUpload={handleFileUpload} handleViewDocument={handleViewDocument} isEditing={isEditing} profile={profile} uploadedFileNames={uploadedFileNames} uploadingDocs={uploadingDocs} />
                                                    </div>
                                                )}
    </>
  );
};

export default DocumentsTab;

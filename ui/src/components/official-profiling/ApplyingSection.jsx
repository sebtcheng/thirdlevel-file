import { Briefcase as FiBriefcase } from '@phosphor-icons/react';
import DocumentList from './DocumentList';

// The "Applying for a Position" switch, shared by the Documents and Legal tabs, and the files it asks for.
const ApplyingSection = ({ documentNames, setP, ...list }) => {
    const { isEditing, profile } = list;
    const applying = Boolean(profile.is_applying_for_position);
    return (
        <section className="rounded-lg border-2 border-brand-800 bg-white p-5 lg:p-6">
            <div className="flex items-start justify-between gap-4 sm:items-center">
                <div className="flex items-start gap-3.5 sm:items-center">
                    <span className={`hidden h-11 w-11 shrink-0 items-center justify-center rounded-md transition-colors sm:flex ${applying ? 'bg-brand-700 text-white' : 'bg-brand-50 text-brand-700'}`}>
                        <FiBriefcase size={24} />
                    </span>
                    <div>
                        <h3 className="text-[17px] font-bold leading-snug text-brand-800">Applying for a position?</h3>
                        <p className="mt-0.5 text-[14px] text-slate-600">
                            {applying
                                ? 'Upload every document below to complete this section.'
                                : `Turn this on to submit your ${documentNames}.`}
                        </p>
                    </div>
                </div>
                <div className="flex shrink-0 items-center gap-2.5">
                    <span className={`text-[14px] font-semibold ${applying ? 'text-brand-800' : 'text-slate-600'}`}>{applying ? 'Yes' : 'No'}</span>
                    <button
                        type="button"
                        role="switch"
                        aria-checked={applying}
                        aria-label="Applying for a position"
                        disabled={!isEditing}
                        onClick={() => setP('is_applying_for_position', !applying)}
                        className={`h-7 w-12 rounded-full p-1 transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${applying ? 'bg-brand-700' : 'bg-slate-300'}`}
                    >
                        <span className={`block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${applying ? 'translate-x-5' : 'translate-x-0'}`} />
                    </button>
                </div>
            </div>
            {applying && (
                <div className="mt-5 border-t border-brand-100 pt-5">
                    <DocumentList {...list} />
                </div>
            )}
        </section>
    );
};

export default ApplyingSection;

import { UserCircle as FiUser, ArrowRight as FiArrowRight, CaretLeft as FiChevronLeft } from '@phosphor-icons/react';

const formatDate = (value) => value
    ? new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : null;

// Shown when one email holds several official records, such as concurrent positions.
const RecordChooser = ({ onBack, onSelect, records }) => (
    <main className="flex min-h-screen items-center justify-center p-4 sm:p-6">
        <div className="card-surface w-full max-w-2xl p-5 sm:p-8">
            <button type="button" onClick={onBack} className="mb-4 inline-flex items-center gap-1.5 text-[14px] font-semibold text-brand-700 hover:text-brand-800">
                <FiChevronLeft size={16} /> Back
            </button>
            <h1 className="text-[24px] font-bold leading-tight text-brand-800">Which record do you want to open?</h1>
            <p className="mt-1.5 text-[15px] text-slate-600">
                This email has {records.length} official records. Details and documents are saved only to the record you open.
            </p>
            <ul className="mt-6 space-y-3">
                {records.map(record => {
                    const place = [...new Set([record.office, record.division, record.region].filter(Boolean).map(v => v.toUpperCase()))].join(' • ');
                    const updated = formatDate(record.updated_at);
                    return (
                        <li key={record.TLOid}>
                            <button
                                type="button"
                                onClick={() => onSelect(record.TLOid)}
                                className="group flex w-full items-center gap-4 rounded-md border border-slate-300 bg-white p-4 text-left hover:border-brand-700 hover:bg-brand-50"
                            >
                                <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-md bg-brand-50 text-brand-700 sm:flex"><FiUser size={24} /></span>
                                <span className="min-w-0 flex-1">
                                    <span className="flex flex-wrap items-center gap-2">
                                        <span className="text-[16px] font-bold uppercase text-brand-800">{record.position_title || 'No position title'}</span>
                                        {record.is_oic && <span className="rounded-full bg-warning-50 px-2.5 py-0.5 text-[12px] font-semibold text-warning-700">OIC{record.designation ? `: ${record.designation}` : ''}</span>}
                                        {record.status && <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[12px] font-semibold text-brand-700">{record.status}</span>}
                                    </span>
                                    <span className="mt-0.5 block text-[14px] font-medium text-heading">{[record.first_name, record.middle_name, record.last_name].filter(Boolean).join(' ')}</span>
                                    {place && <span className="block text-[13px] text-slate-600">{place}</span>}
                                    <span className="mt-1 block text-[13px] text-slate-600">{record.TLOid}{updated ? ` · Last updated ${updated}` : ''}</span>
                                </span>
                                <FiArrowRight size={20} className="shrink-0 text-brand-700" />
                            </button>
                        </li>
                    );
                })}
            </ul>
        </div>
    </main>
);

export default RecordChooser;

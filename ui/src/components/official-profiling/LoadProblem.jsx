import { WarningCircle as FiAlertCircle, ArrowsClockwise as FiRefreshCw, CaretLeft as FiChevronLeft } from '@phosphor-icons/react';

// Shown instead of the form when a profile cannot be loaded, so a blank form is never mistaken for lost data.
const LoadProblem = ({ notFound, onBack, onRetry }) => (
    <main className="flex min-h-screen items-center justify-center p-4 sm:p-6">
        <div role="alert" className="card-surface w-full max-w-lg p-6 text-center sm:p-8">
            <FiAlertCircle size={44} className="mx-auto text-warning-700" />
            <h1 className="mt-3 text-[22px] font-bold leading-tight text-brand-800">
                {notFound ? 'No record found' : 'We could not load this profile'}
            </h1>
            <p className="mt-2 text-[15px] text-slate-600">
                {notFound
                    ? 'There is no official or applicant record under this email.'
                    : 'Saved details and documents were not changed. Please try again. If this continues, sign out and sign in again.'}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button type="button" onClick={onBack} className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2.5 text-[14px] font-semibold text-brand-700 hover:bg-brand-50">
                    <FiChevronLeft size={16} /> Back
                </button>
                {!notFound && (
                    <button type="button" onClick={onRetry} className="inline-flex items-center gap-2 rounded-md bg-brand-800 px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-brand-700">
                        <FiRefreshCw size={16} /> Try again
                    </button>
                )}
            </div>
        </div>
    </main>
);

export default LoadProblem;

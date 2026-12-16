import { CaretLeft as FiChevronLeft, CaretRight as FiChevronRight, PaperPlaneTilt as FiSend, SpinnerGap as FiLoader } from '@phosphor-icons/react';

const buttonBase = 'flex-1 sm:flex-none px-4 sm:px-6 py-3 lg:py-2 font-black text-[13px] uppercase tracking-widest rounded-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50';
const primary = `${buttonBase} bg-brand-800 hover:bg-blue-800 text-white shadow-md`;

// Always-visible Back / Next / Submit bar matching official-profiling/BottomActionBar.
const ApplicationActionBar = ({ step, totalSteps, onPrev, onNext, canSubmit, submitting }) => (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t-2 border-slate-200 p-3 shadow-[0_-4px_20px_rgb(var(--rgb-heading)/0.1)] lg:relative lg:bottom-auto lg:left-auto lg:right-auto lg:z-20 lg:bg-white lg:py-2 lg:px-6 lg:shadow-none flex items-center justify-between gap-4 shrink-0">
        <span className="text-[13px] font-bold text-slate-400 uppercase tracking-widest hidden sm:block">
            Step {step} of {totalSteps}
        </span>
        <div className="flex items-center gap-3 w-full sm:w-auto">
            {step > 1 && (
                <button key="back" type="button" onClick={onPrev} disabled={submitting} className={`${buttonBase} bg-slate-100 hover:bg-slate-200 text-slate-700`}>
                    <FiChevronLeft size={16} /> Back
                </button>
            )}
            {/* Distinct keys: reusing one button would turn a "Next" click into a form submit. */}
            {step < totalSteps && (
                <button key="next" type="button" onClick={onNext} className={primary}>
                    Next <FiChevronRight size={16} />
                </button>
            )}
            {step === totalSteps && canSubmit && (
                <button key="submit" type="submit" disabled={submitting} className={primary}>
                    {submitting ? <FiLoader className="animate-spin" size={16} /> : <FiSend size={16} />}
                    {submitting ? 'Submitting...' : 'Submit'}
                </button>
            )}
        </div>
    </div>
);

export default ApplicationActionBar;

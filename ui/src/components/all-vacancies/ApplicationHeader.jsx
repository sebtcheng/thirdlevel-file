import { User as FiUser, CaretLeft as FiChevronLeft, Lock as FiLock } from '@phosphor-icons/react';

// Slim banner matching official-profiling/HeaderBanner. `completeness` is null when progress does not apply.
const ApplicationHeader = ({ title, subtitle, meta, badge, completeness = null, onBack, onSignOut }) => (
    <header className="bg-brand-800 text-white relative overflow-hidden shadow-lg border-b-2 border-brand-700/20 py-3 px-4 sm:px-6 xl:px-0 shrink-0">
        <div className="absolute -top-[100%] right-[-10%] w-[50%] h-[300%] bg-brand-700 rounded-lg opacity-90 pointer-events-none transform rotate-12 z-0"></div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 relative z-10 xl:flex-nowrap xl:gap-0">
            {/* Back sits above the sidebar; the rest lines up with the form below. */}
            <div className="xl:w-[260px] xl:shrink-0 xl:px-5">
                <button type="button" onClick={onBack} className="flex items-center gap-2 text-slate-300 hover:text-white font-bold text-[13px] uppercase tracking-wider transition-all">
                    <FiChevronLeft size={16} /> Back
                </button>
            </div>
            <div className="contents xl:block xl:min-w-0 xl:flex-1 xl:px-6">
                <div className="contents xl:mx-auto xl:flex xl:w-full xl:max-w-[1400px] xl:items-center xl:gap-5">
                    <div className="order-2 flex w-full sm:w-[calc(100%-11rem)] items-center gap-4 min-w-0 xl:order-none xl:w-auto xl:flex-1">
                        <div className="w-12 h-12 md:w-14 md:h-14 shrink-0 bg-white/10 rounded-full flex items-center justify-center text-white/60 border border-white/20 shadow-lg shadow-black/10">
                            <FiUser size={26} />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2.5 flex-wrap">
                                <h1 className="person-title text-xl md:text-2xl text-white tracking-tight leading-tight break-words">{title}</h1>
                                {badge && (
                                    <span className="inline-flex items-center px-2.5 py-0.5 bg-gold text-brand-800 text-[12px] font-black uppercase tracking-wider rounded-full shadow-sm">{badge}</span>
                                )}
                            </div>
                            <p className="text-blue-200/80 text-[15px] font-medium mt-0.5 leading-snug">{subtitle}</p>
                            {meta && <p className="text-blue-200/80 text-[13px] font-medium mt-0.5">{meta}</p>}
                        </div>
                    </div>

                    {completeness !== null && (
                        <div className="order-3 shrink-0 xl:order-none">
                            <div className="w-40 bg-brand-700 border border-white/5 rounded-2xl px-3 py-2 shadow-lg flex flex-col justify-center">
                                <p className="text-blue-100 text-[12px] font-black uppercase tracking-widest leading-none">Progress</p>
                                <div className="flex items-center gap-3 mt-1">
                                    <p className="text-gold font-black text-[20px] leading-none">{completeness}%</p>
                                    <div className="flex-1 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                                        <div className="h-full bg-gold" style={{ width: `${completeness}%` }} />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {onSignOut && (
                        <div className="order-1 ml-auto flex shrink-0 items-center xl:order-none xl:ml-0">
                            <button type="button" onClick={onSignOut} className="flex items-center gap-2 text-slate-300 hover:text-red-400 font-bold text-[13px] uppercase tracking-wider transition-all">
                                <FiLock size={14} /> Sign Out
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    </header>
);

export default ApplicationHeader;



import { Users, UserPlus, ShieldCheck, Copy, Clock, CheckCircle, WarningCircle, XCircle } from '@phosphor-icons/react';

const StatsCards = ({ activeTab, approvalKpis = {}, kpiCounts, navigate, setActiveTab, setLevelFilter, setOfficeFilter, setPositionFilter, setRegionFilter, setStatusTab, setStrandFilter, statusTab }) => {
  return (
    <>
                        {(statusTab === 'For Approval' || statusTab === 'Rejected') ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 w-full ui-stagger">
                                {/* Card 1: Pending Approvals */}
                                <div
                                    onClick={() => {
                                        setStatusTab('For Approval');
                                        navigate?.('/officials-registry?status=For%20Approval');
                                    }}
                                    className={`card-surface card-interactive rounded-xl overflow-hidden cursor-pointer flex flex-col ${statusTab === 'For Approval' ? 'ring-2 ring-brand-800 shadow-md' : ''}`}
                                >
                                    <div className="bg-brand-800 px-4 py-2.5 flex items-center gap-2 text-white">
                                        <Clock size={17} className="shrink-0 text-white" />
                                        <div className="font-heading font-bold text-[15px] leading-snug text-white truncate">Pending Approvals</div>
                                    </div>
                                    <div className="px-4 py-3.5 bg-white flex items-baseline gap-2.5">
                                        <span className="font-heading font-extrabold tabular-nums text-[30px] text-brand-800 leading-none">{approvalKpis.pendingCount ?? 0}</span>
                                        <span className="font-body italic text-[12.5px] text-secondary">awaiting review</span>
                                    </div>
                                </div>

                                {/* Card 2: Complete Profiles */}
                                <div className="card-surface rounded-xl overflow-hidden flex flex-col">
                                    <div className="bg-brand-600 px-4 py-2.5 flex items-center gap-2 text-white">
                                        <CheckCircle size={17} className="shrink-0 text-white" />
                                        <div className="font-heading font-bold text-[15px] leading-snug text-white truncate">Complete Profiles</div>
                                    </div>
                                    <div className="px-4 py-3.5 bg-white flex items-baseline gap-2.5">
                                        <span className="font-heading font-extrabold tabular-nums text-[30px] text-brand-600 leading-none">{approvalKpis.completeCount ?? 0}</span>
                                        <span className="font-body italic text-[12.5px] text-secondary">100% compliant</span>
                                    </div>
                                </div>

                                {/* Card 3: Incomplete / Unassigned */}
                                <div className="card-surface rounded-xl overflow-hidden flex flex-col">
                                    <div className="bg-warning-700 px-4 py-2.5 flex items-center gap-2 text-white">
                                        <WarningCircle size={17} className="shrink-0 text-white" />
                                        <div className="font-heading font-bold text-[15px] leading-snug text-white truncate">Incomplete / Unassigned</div>
                                    </div>
                                    <div className="px-4 py-3.5 bg-white flex items-baseline gap-2.5">
                                        <span className="font-heading font-extrabold tabular-nums text-[30px] text-warning-700 leading-none">{approvalKpis.incompleteCount ?? 0}</span>
                                        <span className="font-body italic text-[12.5px] text-secondary">needs completion</span>
                                    </div>
                                </div>

                                {/* Card 4: Rejected */}
                                <div
                                    onClick={() => {
                                        setStatusTab('Rejected');
                                        navigate?.('/officials-registry?status=Rejected');
                                    }}
                                    className={`card-surface card-interactive rounded-xl overflow-hidden cursor-pointer flex flex-col ${statusTab === 'Rejected' ? 'ring-2 ring-danger-700 shadow-md' : ''}`}
                                >
                                    <div className="bg-danger-700 px-4 py-2.5 flex items-center gap-2 text-white">
                                        <XCircle size={17} className="shrink-0 text-white" />
                                        <div className="font-heading font-bold text-[15px] leading-snug text-white truncate">Rejected</div>
                                    </div>
                                    <div className="px-4 py-3.5 bg-white flex items-baseline gap-2.5">
                                        <span className="font-heading font-extrabold tabular-nums text-[30px] text-danger-700 leading-none">{approvalKpis.rejectedCount ?? 0}</span>
                                        <span className="font-body italic text-[12.5px] text-secondary">rejected applications</span>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 w-full ui-stagger">
                                {/* Card 1: Total Third Level Officials */}
                                <div
                                    onClick={() => {
                                        setActiveTab(prev => prev === 'Third Level Officials' ? 'All' : 'Third Level Officials');
                                        setStatusTab('Active');
                                        setPositionFilter('All');
                                        setStrandFilter('All');
                                        setOfficeFilter('All');
                                        setLevelFilter('All');
                                        setRegionFilter('All');
                                    }}
                                    className={`card-surface card-interactive rounded-xl overflow-hidden cursor-pointer flex flex-col ${activeTab === 'Third Level Officials' && statusTab !== 'Vacant' ? 'ring-2 ring-brand-800 shadow-md' : ''}`}
                                >
                                    <div className="bg-brand-800 px-4 py-2.5 flex items-center gap-2 text-white">
                                        <Users size={17} className="shrink-0 text-white" />
                                        <div className="font-heading font-bold text-[15px] leading-snug text-white truncate">Third Level Officials</div>
                                    </div>
                                    <div className="px-4 py-3.5 bg-white flex items-baseline gap-2.5">
                                        <span className="font-heading font-extrabold tabular-nums text-[30px] text-brand-800 leading-none">{kpiCounts.totalThirdLevel}</span>
                                        <span className="font-body italic text-[12.5px] text-secondary">active in view</span>
                                    </div>
                                </div>

                                {/* Card 2: Total Vacant Positions */}
                                <div
                                    onClick={() => {
                                        setStatusTab(prev => prev === 'Vacant' ? 'Active' : 'Vacant');
                                        setActiveTab('All');
                                        setPositionFilter('All');
                                        setStrandFilter('All');
                                        setOfficeFilter('All');
                                        setLevelFilter('All');
                                        setRegionFilter('All');
                                    }}
                                    className={`card-surface card-interactive rounded-xl overflow-hidden cursor-pointer flex flex-col ${statusTab === 'Vacant' ? 'ring-2 ring-danger-700 shadow-md' : ''}`}
                                >
                                    <div className="bg-danger-700 px-4 py-2.5 flex items-center gap-2 text-white">
                                        <UserPlus size={17} className="shrink-0 text-white" />
                                        <div className="font-heading font-bold text-[15px] leading-snug text-white truncate">Vacant Positions</div>
                                    </div>
                                    <div className="px-4 py-3.5 bg-white flex items-baseline gap-2.5">
                                        <span className="font-heading font-extrabold tabular-nums text-[30px] text-danger-700 leading-none">{kpiCounts.totalVacant}</span>
                                        <span className="font-body italic text-[12.5px] text-secondary">vacant in view</span>
                                    </div>
                                </div>

                                {/* Card 3: Total Officers-in-Charge */}
                                <div
                                    onClick={() => {
                                        setActiveTab(prev => prev === 'Officer in Charge' ? 'All' : 'Officer in Charge');
                                        setStatusTab('Active');
                                        setPositionFilter('All');
                                        setStrandFilter('All');
                                        setOfficeFilter('All');
                                        setLevelFilter('All');
                                        setRegionFilter('All');
                                    }}
                                    className={`card-surface card-interactive rounded-xl overflow-hidden cursor-pointer flex flex-col ${activeTab === 'Officer in Charge' && statusTab !== 'Vacant' ? 'ring-2 ring-warning-700 shadow-md' : ''}`}
                                >
                                    <div className="bg-warning-700 px-4 py-2.5 flex items-center gap-2 text-white">
                                        <ShieldCheck size={17} className="shrink-0 text-white" />
                                        <div className="font-heading font-bold text-[15px] leading-snug text-white truncate">Officers-in-Charge</div>
                                    </div>
                                    <div className="px-4 py-3.5 bg-white flex items-baseline gap-2.5">
                                        <span className="font-heading font-extrabold tabular-nums text-[30px] text-warning-700 leading-none">{kpiCounts.totalOic}</span>
                                        <span className="font-body italic text-[12.5px] text-secondary">active in view</span>
                                    </div>
                                </div>

                                {/* Card 4: Total Concurrent Position Holders */}
                                <div
                                    onClick={() => {
                                        setActiveTab(prev => prev === 'Concurrent Positions' ? 'All' : 'Concurrent Positions');
                                        setStatusTab('Active');
                                        setPositionFilter('All');
                                        setStrandFilter('All');
                                        setOfficeFilter('All');
                                        setLevelFilter('All');
                                        setRegionFilter('All');
                                    }}
                                    className={`card-surface card-interactive rounded-xl overflow-hidden cursor-pointer flex flex-col ${activeTab === 'Concurrent Positions' && statusTab !== 'Vacant' ? 'ring-2 ring-brand-600 shadow-md' : ''}`}
                                >
                                    <div className="bg-brand-600 px-4 py-2.5 flex items-center gap-2 text-white">
                                        <Copy size={17} className="shrink-0 text-white" />
                                        <div className="font-heading font-bold text-[15px] leading-snug text-white truncate">Concurrent Position Holders</div>
                                    </div>
                                    <div className="px-4 py-3.5 bg-white flex items-baseline gap-2.5">
                                        <span className="font-heading font-extrabold tabular-nums text-[30px] text-brand-600 leading-none">{kpiCounts.totalConcurrent}</span>
                                        <span className="font-body italic text-[12.5px] text-secondary">active in view</span>
                                    </div>
                                </div>
                            </div>
                        )}
    </>
  );
};

export default StatsCards;

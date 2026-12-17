import React from 'react';
import { Shield as FiShield } from '@phosphor-icons/react';

const STATUTORY_QUESTIONS = [
    {
        key: 'pending_admin_case',
        label: '1. Do you have any pending administrative case/s filed against you?'
    },
    {
        key: 'guilty_admin_details',
        label: '2. Have you ever been found guilty of any administrative offense?'
    },
    {
        key: 'criminally_charged_details',
        label: '3. Have you been criminally charged before any regular court or tribunal?'
    },
    {
        key: 'convicted_crime_details',
        label: '4. Have you ever been convicted of any crime or violation of any law, decree, or ordinance?'
    }
];

const StatutoryDeclarationsSection = ({
    statutoryData,
    setStatutoryData,
    readOnly = false,
    children
}) => {
    const handleToggle = (key, val) => {
        setStatutoryData(prev => ({
            ...prev,
            [key]: val
        }));
    };

    return (
        <div className="bg-white border-2 border-brand-800 rounded-lg p-5 lg:p-6 space-y-6 shadow-none">
            <div className="border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                    <FiShield className="text-brand-800" size={20} />
                    <h3 className="text-[15px] font-black text-brand-800 uppercase tracking-[0.05em]">
                        6. Statutory Civil Service Background Disclosures
                    </h3>
                </div>
                <p className="text-[13px] font-semibold text-slate-500 mt-1">
                    Standard background disclosures required for presidential and executive appointment consideration.
                </p>
            </div>

            <fieldset disabled={readOnly} className="space-y-3.5 border-0 p-0 m-0 min-w-0">
                {STATUTORY_QUESTIONS.map(item => {
                    const currentVal = statutoryData[item.key] || 'No';
                    return (
                        <div
                            key={item.key}
                            className="p-4 rounded-lg bg-slate-50/70 border-2 border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                            <span className="text-[15px] font-bold text-slate-700 max-w-xl leading-relaxed">
                                {item.label}
                            </span>
                            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                                {['No', 'Yes'].map(opt => {
                                    const isSelected = currentVal === opt;
                                    return (
                                        <button
                                            key={opt}
                                            type="button"
                                            onClick={() => handleToggle(item.key, opt)}
                                            className={`px-5 py-2 rounded-lg text-[13px] font-black uppercase tracking-wider transition-all ${
                                                isSelected
                                                    ? opt === 'Yes'
                                                        ? 'bg-amber-600 text-white shadow-sm'
                                                        : 'bg-brand-800 text-white shadow-sm'
                                                    : 'bg-white border-2 border-slate-200 text-slate-500 hover:border-slate-300'
                                            }`}
                                        >
                                            {opt}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </fieldset>

            {/* Kept outside the fieldset so submitted files can still be opened in read-only mode. */}
            {children}
        </div>
    );
};

export default StatutoryDeclarationsSection;


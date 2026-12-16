import React from 'react';
import { Briefcase as FiBriefcase, MapPin as FiMapPin } from '@phosphor-icons/react';
import { EXECUTIVE_POSITIONS, TARGET_DEPED_REGIONS } from './constants';
import FloatingLabelInput from '../forms/FloatingLabelInput.jsx';

const ExecutivePositionSection = ({
    fieldErrors = [],
    appliedPosition,
    setAppliedPosition,
    targetRegion,
    setTargetRegion,
    duplicateError = ''
}) => {
    const posError = fieldErrors.find((er) => er.id === 'timon-position')?.message;
    const regError = fieldErrors.find((er) => er.id === 'timon-region')?.message || duplicateError;

    return (
        <div className="bg-white border-2 border-brand-800 rounded-lg p-5 lg:p-6 space-y-6 shadow-none">
            <div className="border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                    <FiBriefcase className="text-brand-800" size={20} />
                    <h3 className="text-[15px] font-black text-brand-800 uppercase tracking-[0.05em]">
                        1. Target Executive Designation & Region
                    </h3>
                </div>
                <p className="text-[13px] font-semibold text-slate-500 mt-1 leading-relaxed">
                    Select one of the four sanctioned Third Level Executive designations and your target deployment region. Submissions are processed through the general executive pool and do not require selecting an individual plantilla item.
                </p>
            </div>

            {/* Target Executive Position Dropdown */}
            <div className="space-y-2">
                <FloatingLabelInput as="select" id="timon-position" error={posError} label="Target Executive Position" requiredMark icon={<FiBriefcase size={18} />} className="w-full" value={appliedPosition} onChange={e => setAppliedPosition(e.target.value)}>
                        <option value="">Select target executive position...</option>
                        {EXECUTIVE_POSITIONS.map(pos => (
                            <option key={pos.code} value={pos.code}>
                                {pos.title}
                            </option>
                        ))}
                    </FloatingLabelInput>
            </div>

            {/* Target Region Dropdown */}
            <div className="space-y-2 pt-2">
                <FloatingLabelInput as="select" id="timon-region" error={regError} label="Target DepEd Region" requiredMark icon={<FiMapPin size={18} />} className="w-full" value={targetRegion} onChange={e => setTargetRegion(e.target.value)}>
                        <option value="">Select target DepEd region...</option>
                        {TARGET_DEPED_REGIONS.map(reg => (
                            <option key={reg} value={reg}>
                                {reg}
                            </option>
                        ))}
                    </FloatingLabelInput>
            </div>
        </div>
    );
};

export default ExecutivePositionSection;


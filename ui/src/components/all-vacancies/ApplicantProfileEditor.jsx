import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X as FiX, Plus as FiPlus, Trash as FiTrash2, SpinnerGap as FiLoader, FloppyDisk as FiSave, Info as FiInfo, DotsSixVertical as FiGrip, CaretUp as FiUp, CaretDown as FiDown } from '@phosphor-icons/react';
import Swal from 'sweetalert2';
import FloatingLabelInput from '../forms/FloatingLabelInput.jsx';
import FormErrorSummary from '../forms/FormErrorSummary.jsx';
import {
    EMPTY_ROWS, TRAINING_TYPES, buildInitialProfile, formatBirthDateAndAge, formatDuration,
    headerSignature, profileFieldId, today, validateProfile
} from './applicantProfile.js';
import { apiUrl } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';

const draftKey = (user) => `timon_applicant_profile_draft_${user?.uid || user?.email || ''}`;

// Unfinished work survives a page refresh. Session storage, so it is gone once the tab is closed on a shared computer.
const readDraft = (user) => {
    try {
        return JSON.parse(sessionStorage.getItem(draftKey(user)));
    } catch {
        return null;
    }
};
export const clearProfileDraft = (user) => sessionStorage.removeItem(draftKey(user));

const loadTimonProfile = async (email, token) => {
    if (!email) return null;
    try {
        const response = await fetch(apiUrl(`/api/third-level/official-profiling/by-email?email=${encodeURIComponent(email)}`), {
            headers: { Authorization: `Bearer ${token}` }
        });
        const result = await response.json();
        return response.ok && result.success ? result.data : null;
    } catch {
        return null; // The profile can still be filled in by hand.
    }
};

const ApplicantProfileEditor = ({ header, formData, isExternal = false, onSave, onClose }) => {
    const { user, token } = useAuth();
    const [profile, setProfile] = useState(() => readDraft(user));
    const [showErrors, setShowErrors] = useState(false);
    const [saving, setSaving] = useState(false);
    const scrollRef = useRef(null);
    const [drag, setDrag] = useState(null); // { key, from, over } while a row is being dragged.

    useEffect(() => {
        if (profile) return undefined;
        let alive = true;
        loadTimonProfile(user?.email, token).then(timon => {
            if (alive) setProfile(buildInitialProfile({ user, ...formData, timon }));
        });
        return () => { alive = false; };
        // Runs once: later changes belong to the applicant.
    }, []);

    useEffect(() => {
        if (!profile) return;
        try {
            sessionStorage.setItem(draftKey(user), JSON.stringify(profile));
        } catch {
            // Storage is full or blocked; the editor still works.
        }
    }, [profile]);

    const missing = profile ? validateProfile(profile, header) : [];
    const missingIds = new Set(missing.map(e => e.id));

    const setField = (field, value) => setProfile(prev => ({ ...prev, [field]: value }));
    const setCell = (key, index, field, value) => setProfile(prev => ({
        ...prev,
        [key]: prev[key].map((row, i) => (i === index ? { ...row, [field]: value } : row))
    }));
    const addRow = (key) => setProfile(prev => ({ ...prev, [key]: [...prev[key], { ...EMPTY_ROWS[key] }] }));
    const removeRow = (key, index) => setProfile(prev => {
        const rows = prev[key].filter((_row, i) => i !== index);
        return { ...prev, [key]: rows.length ? rows : [{ ...EMPTY_ROWS[key] }] };
    });

    const moveRow = (key, from, to) => setProfile(prev => {
        if (to < 0 || to >= prev[key].length || from === to) return prev;
        const rows = [...prev[key]];
        rows.splice(to, 0, ...rows.splice(from, 1));
        return { ...prev, [key]: rows };
    });

    // Only the handle starts a drag, so text in the fields can still be selected.
    const dropZone = (key, index) => ({
        onDragOver: (e) => {
            if (drag?.key !== key) return;
            e.preventDefault();
            if (drag.over !== index) setDrag({ ...drag, over: index });
        },
        onDrop: (e) => {
            if (drag?.key !== key) return;
            e.preventDefault();
            moveRow(key, drag.from, index);
            setDrag(null);
        }
    });
    const renderMoveControls = (key, index, title) => (
        <div className="mt-5 flex shrink-0 flex-col items-center text-secondary">
            <button type="button" onClick={() => moveRow(key, index, index - 1)} disabled={index === 0} className="rounded p-1 hover:bg-brand-50 hover:text-brand-800 disabled:opacity-30" aria-label={`Move ${title} row ${index + 1} up`} title="Move up">
                <FiUp size={16} />
            </button>
            <span
                draggable
                onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', '');
                    e.dataTransfer.setDragImage(e.currentTarget.closest('[data-row]'), 20, 20);
                    setDrag({ key, from: index, over: index });
                }}
                onDragEnd={() => setDrag(null)}
                className="cursor-grab rounded p-1 hover:bg-brand-50 hover:text-brand-800 active:cursor-grabbing"
                title="Drag to change the order"
                aria-hidden="true"
            >
                <FiGrip size={20} />
            </span>
            <button type="button" onClick={() => moveRow(key, index, index + 1)} disabled={index === profile[key].length - 1} className="rounded p-1 hover:bg-brand-50 hover:text-brand-800 disabled:opacity-30" aria-label={`Move ${title} row ${index + 1} down`} title="Move down">
                <FiDown size={16} />
            </button>
        </div>
    );

    const handleSave = async () => {
        if (missing.length > 0) {
            setShowErrors(true);
            scrollRef.current?.scrollTo({ top: 0 });
            return;
        }
        setSaving(true);
        try {
            const { createProfileFiles } = await import('./applicantProfileFiles.js');
            const files = await createProfileFiles(profile, header, header.photo_id ? apiUrl(`/api/binary/${header.photo_id}`) : '');
            const { omitted: _omitted, ...answers } = profile;
            const saved = await onSave(files, { ...header, ...answers, signature: headerSignature(header) });
            if (saved) onClose();
        } catch (err) {
            console.error('[Applicant Profile]', err);
            Swal.fire({
                icon: 'error',
                title: 'Files Not Created',
                text: 'Your answers are kept. Please check your connection and save again.',
                confirmButtonColor: 'var(--color-brand-800)'
            });
        } finally {
            setSaving(false);
        }
    };

    // Missing required fields are tinted from the start and show their message after a save attempt.
    const field = (id) => ({
        id,
        // Important: the shared field's own background class would win otherwise.
        inputClassName: missingIds.has(id) ? '!bg-warning-50 !border-warning-700' : '',
        error: showErrors ? missing.find(e => e.id === id)?.message : undefined
    });
    const cell = (key, index, name, label, props = {}) => (
        <FloatingLabelInput
            {...field(profileFieldId(key, index, name))}
            label={label}
            value={profile[key][index][name]}
            onChange={e => setCell(key, index, name, e.target.value)}
            maxLength={250}
            {...props}
        />
    );

    const renderSection = (key, title, note, renderRow, addLabel, notApplicable, reminder, sortable = false) => (
        <section className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-muted pb-2">
                <div>
                    <h4 className="font-ui text-[15px] font-bold text-heading">{title}</h4>
                    {note && <p className="text-[13px] text-secondary">{note}</p>}
                </div>
                {notApplicable && (
                    <label className="flex items-center gap-2 text-[13px] font-semibold text-heading">
                        <input type="checkbox" checked={profile[notApplicable]} onChange={e => setField(notApplicable, e.target.checked)} />
                        Not applicable (N/A)
                    </label>
                )}
            </div>
            {reminder && (
                <p role="note" className="flex items-start gap-2 rounded-md border border-warning-200 bg-warning-50 px-3 py-2 text-[13px] font-semibold text-warning-700">
                    <FiInfo size={16} className="mt-0.5 shrink-0" /> {reminder}
                </p>
            )}
            {!(notApplicable && profile[notApplicable]) && (
                <>
                    {profile[key].map((row, i) => (
                        <div
                            key={i}
                            data-row
                            {...(sortable ? dropZone(key, i) : {})}
                            className={`flex items-start gap-2 rounded-md border p-3 ${drag?.key === key && drag.over === i && drag.from !== i ? 'border-brand-800 bg-brand-50' : 'border-muted'} ${drag?.key === key && drag.from === i ? 'opacity-50' : ''}`}
                        >
                            {sortable && profile[key].length > 1 && renderMoveControls(key, i, title)}
                            <div className="grid min-w-0 flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">{renderRow(row, i)}</div>
                            <button
                                type="button"
                                onClick={() => removeRow(key, i)}
                                className="mt-6 rounded-md bg-danger-50 p-2 text-danger-700 hover:bg-danger-100"
                                aria-label={`Remove ${title} row ${i + 1}`}
                                title="Remove row"
                            >
                                <FiTrash2 size={16} />
                            </button>
                        </div>
                    ))}
                    <button type="button" onClick={() => addRow(key)} className="inline-flex items-center gap-1.5 rounded-md border border-brand-800 px-3 py-2 text-[13px] font-bold text-brand-800 hover:bg-brand-50">
                        <FiPlus size={14} /> {addLabel}
                    </button>
                </>
            )}
        </section>
    );

    const educationRow = (key) => (_row, i) => (
        <>
            {cell(key, i, 'course', 'Course', { className: 'lg:col-span-4' })}
            {cell(key, i, 'school', 'School / University', { className: 'lg:col-span-4' })}
            {cell(key, i, 'year', 'Year Graduated', { className: 'lg:col-span-2', maxLength: 20 })}
            {cell(key, i, 'honors', 'Honors Received', { className: 'lg:col-span-2' })}
        </>
    );
    const omittedNote = (key, what) => (profile.omitted?.[key] > 0
        ? ` Your ${profile[key].length > 1 ? 'latest ' : ''}${what} were filled in from your TIMON profile; ${profile.omitted[key]} older one(s) were left out.`
        : '');

    // A portal keeps these fields out of the application <form>, so Enter never submits the application.
    return createPortal(
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-900/75 p-0 sm:p-6" role="dialog" aria-modal="true" aria-label="Accomplished Applicant Profile">
            <div className="flex h-full w-full max-w-6xl flex-col overflow-hidden bg-white shadow-xl sm:h-[92vh] sm:rounded-card">
                <div className="flex shrink-0 items-center justify-between gap-3 bg-brand-800 px-5 py-3.5 text-white">
                    <h3 className="font-ui text-[17px] font-bold text-white">Accomplished Applicant Profile</h3>
                    <button type="button" onClick={onClose} disabled={saving} className="rounded-md bg-white/15 p-1.5 hover:bg-white/25 disabled:opacity-50" aria-label="Close applicant profile">
                        <FiX size={18} />
                    </button>
                </div>

                <div ref={scrollRef} className="min-h-0 flex-1 space-y-7 overflow-y-auto p-5 lg:p-6">
                    {!profile ? (
                        <div className="flex h-full items-center justify-center gap-2 text-secondary" role="status">
                            <FiLoader size={22} className="animate-spin" /> Filling in what we already have...
                        </div>
                    ) : (
                        <>
                            {showErrors && <FormErrorSummary errors={missing} title="Please complete these fields" />}
                            <p className="flex items-start gap-2 rounded-md border border-brand-200 bg-brand-50 p-3 text-[13px] text-heading">
                                <FiInfo size={18} className="mt-0.5 shrink-0 text-brand-800" />
                                We filled in what you already provided. Check every detail, complete the highlighted fields, then save. The PDF, Word and PowerPoint files are created for you.
                            </p>

                            <section className="space-y-3">
                                <dl className="grid grid-cols-1 gap-3 rounded-md bg-brand-50 p-4 text-[15px] sm:grid-cols-2">
                                    {[
                                        ['Position applying for', header.position],
                                        ['Name', header.name],
                                        ['Mobile number', header.mobile],
                                        ['Date of birth and age', formatBirthDateAndAge(header.birth_date) || 'Missing']
                                    ].map(([label, value]) => (
                                        <div key={label} className="min-w-0">
                                            <dt className="text-[13px] font-semibold text-secondary">{label}</dt>
                                            <dd className={`break-words font-semibold ${value === 'Missing' ? 'text-danger-700' : 'text-heading'}`}>{value}</dd>
                                        </div>
                                    ))}
                                </dl>
                                <p className="text-[13px] text-secondary">To change the details above, close this window and go to the Profile & Designation tab.</p>
                                {!header.photo_id && (
                                    <p role="note" className="flex items-start gap-2 rounded-md border border-warning-200 bg-warning-50 px-3 py-2 text-[13px] font-semibold text-warning-700">
                                        <FiInfo size={16} className="mt-0.5 shrink-0" /> The PowerPoint uses your ID picture. Upload it first (item 10), or you will need to save this profile again.
                                    </p>
                                )}
                                <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
                                    {[['current_position', 'Current Position and Assignment'], ['current_designation', 'Current Designation and Assignment'], ['email', 'Email Address']].map(([name, label]) => (
                                        <FloatingLabelInput key={name} {...field(profileFieldId(name))} label={label} requiredMark value={profile[name]} maxLength={250} onChange={e => setField(name, e.target.value)} />
                                    ))}
                                </div>
                            </section>

                            {renderSection('college', 'Educational Attainment: College Degree', 'Required.', educationRow('college'), 'Add college degree')}
                            {renderSection('graduate', 'Educational Attainment: Graduate Studies', 'Leave blank if none.', educationRow('graduate'), 'Add graduate studies')}
                            {renderSection('eligibility', 'Eligibility', 'Leave blank if none.', (_row, i) => (
                                <>
                                    {cell('eligibility', i, 'title', 'Eligibility', { className: 'sm:col-span-2 lg:col-span-6' })}
                                    {cell('eligibility', i, 'date', 'Date of Exam / Conferment', { className: 'lg:col-span-3', type: 'date', max: today() })}
                                    {cell('eligibility', i, 'rating', 'Rating', { className: 'lg:col-span-3', maxLength: 50 })}
                                </>
                            ), 'Add eligibility')}
                            {renderSection('experience', 'Managerial Experience', `Required. Remove positions that are not managerial.${omittedNote('experience', 'positions')}`, (row, i) => (
                                <>
                                    {cell('experience', i, 'position', 'Position / Designation', { className: 'lg:col-span-6' })}
                                    {cell('experience', i, 'office', 'Office / Agency', { className: 'lg:col-span-6' })}
                                    {cell('experience', i, 'start', 'From', { className: 'lg:col-span-3', type: 'date', max: today() })}
                                    {cell('experience', i, 'end', 'To', { className: 'lg:col-span-3', type: 'date', min: row.start || undefined, disabled: row.present, ...(row.present ? { value: '' } : {}) })}
                                    <label className="flex items-center gap-2 text-[13px] font-semibold text-heading lg:col-span-3 lg:pt-6">
                                        <input type="checkbox" checked={row.present} onChange={e => setCell('experience', i, 'present', e.target.checked)} />
                                        Up to the present
                                    </label>
                                    <p className="self-center text-[13px] text-secondary lg:col-span-3 lg:pt-6">
                                        Length: <span className="font-semibold text-heading">{formatDuration(row.start, row.present ? today() : row.end) || '-'}</span>
                                    </p>
                                </>
                            ), 'Add managerial experience', 'experience_na',
                            'Managerial positions must be from recent dates. List your most recent position first. Drag a position by its handle, or use the arrows, to change the order.', true)}
                            {renderSection('trainings', 'Relevant Training / Workshops / Seminars (Leadership / Managerial)', `Leave blank if none.${omittedNote('trainings', 'trainings')}`, (row, i) => (
                                <>
                                    {cell('trainings', i, 'title', 'Training', { className: 'sm:col-span-2 lg:col-span-12' })}
                                    {cell('trainings', i, 'type', 'Type of Activity', {
                                        className: 'lg:col-span-4', as: 'select', maxLength: undefined,
                                        children: ['', ...TRAINING_TYPES].map(type => <option key={type} value={type}>{type || 'Select type'}</option>)
                                    })}
                                    {cell('trainings', i, 'start', 'From', { className: 'lg:col-span-4', type: 'date', max: today() })}
                                    {cell('trainings', i, 'end', 'To', { className: 'lg:col-span-4', type: 'date', min: row.start || undefined })}
                                </>
                            ), 'Add training')}
                            {renderSection('ratings', 'Performance Ratings', isExternal ? 'Required.' : 'Required. Last two (2) years, OPCRF and CESPES.', (_row, i) => (
                                <>
                                    {cell('ratings', i, 'period', 'Rating Period', { className: 'lg:col-span-8', placeholder: isExternal ? 'e.g. 2025' : 'e.g. 2025 (OPCRF)' })}
                                    {cell('ratings', i, 'rating', 'Rating / Score', { className: 'lg:col-span-4', maxLength: 50 })}
                                </>
                            ), 'Add rating', 'ratings_na',
                            isExternal ? 'For external applicants: enter your most recent performance rating.' : undefined)}
                        </>
                    )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-muted bg-white px-5 py-3">
                    <p className="text-[13px] text-secondary" role="status">
                        {profile && (missing.length > 0 ? `${missing.length} field(s) still needed` : 'All required fields are complete')}
                    </p>
                    <div className="flex gap-2">
                        <button type="button" onClick={onClose} disabled={saving} className="rounded-md bg-brand-50 px-4 py-2.5 text-[13px] font-bold text-brand-800 hover:bg-brand-100 disabled:opacity-50">
                            Close and finish later
                        </button>
                        <button type="button" onClick={handleSave} disabled={saving || !profile} className="inline-flex items-center gap-2 rounded-md bg-brand-800 px-4 py-2.5 text-[13px] font-bold text-white hover:opacity-95 disabled:opacity-50">
                            {saving ? <FiLoader size={16} className="animate-spin" /> : <FiSave size={16} />}
                            {saving ? 'Creating files...' : 'Save and create files'}
                        </button>
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default ApplicantProfileEditor;

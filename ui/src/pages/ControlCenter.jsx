import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Calendar, Lock, LockOpen, SpinnerGap } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import { apiUrl } from '../utils/api';
import AdminLayout from '../components/layout/AdminLayout';
import FloatingLabelInput from '../components/forms/FloatingLabelInput';

const manilaDate = value => value ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(value)) : '';

export default function ControlCenter() {
    const { user, token } = useAuth();
    const allowed = ['Central Office', 'Admin', 'Super User', 'Personnel Admin'].includes(user?.role);
    const [status, setStatus] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [dateError, setDateError] = useState('');

    useEffect(() => {
        if (!allowed) return;
        const controller = new AbortController();
        fetch(apiUrl('/api/pooling/status'), { signal: controller.signal })
            .then(async res => {
                const data = await res.json();
                if (!res.ok || !data.success) throw new Error('Unable to load Application Portal availability.');
                setStatus(data);
                setStartDate(manilaDate(data.intake_start_date));
                setEndDate(manilaDate(data.intake_end_date));
            })
            .catch(err => { if (err.name !== 'AbortError') setError(err.message); });
        return () => controller.abort();
    }, [allowed]);

    const saveSettings = async (payload, successMessage) => {
        setBusy(true);
        setError('');
        setMessage('');
        try {
            const res = await fetch(apiUrl('/api/pooling/status'), {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (!res.ok || !data.success) throw new Error(data.error || 'Unable to update Application Portal availability.');
            setStatus(data);
            setMessage(successMessage);
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };

    const saveDates = event => {
        event.preventDefault();
        if (!startDate || !endDate || endDate < startDate) {
            setDateError('Choose both dates. The end date must be on or after the start date.');
            return;
        }
        setDateError('');
        saveSettings({ start_date: startDate, end_date: endDate }, 'Submission dates saved. The lock setting is unchanged.');
    };

    if (!allowed) return <Navigate to="/home" replace />;
    return (
        <AdminLayout
            pageTitle="Control Center"
            pageSubtitle="Manage public access to the Application Portal and application submissions."
        >
            <main className="p-6 md:p-8 flex-1 w-full">
                {error && <p role="alert" className="mb-4 rounded-xl border border-danger-200 bg-danger-50 px-4 py-3 font-body text-[14px] text-[#B42318]">{error}</p>}
                {message && <p role="status" className="mb-4 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 font-body text-[14px] text-brand-800">{message}</p>}
                {!status && !error && (
                    <div className="card-surface rounded-xl p-10 flex items-center justify-center">
                        <SpinnerGap aria-label="Loading availability" className="animate-spin text-[#0B2A4A]" size={28} />
                    </div>
                )}
                {status && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
                        {/* Left Card: Portal Access (Application Portal) */}
                        <section className="card-surface rounded-xl p-6 flex flex-col justify-between h-full">
                            <div>
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${status.is_intake_active ? 'bg-success-50 text-success-700' : 'bg-danger-50 text-[#B42318]'}`}>
                                            {status.is_intake_active ? <LockOpen size={20} /> : <Lock size={20} />}
                                        </div>
                                        <h2 className="font-ui text-[17px] font-bold text-[#0B2A4A]">Application Portal</h2>
                                    </div>
                                    <span className={`inline-flex items-center rounded-full border px-3 py-1 font-ui text-[12px] font-bold ${status.isOpen ? 'border-success-200 bg-success-50 text-success-700' : 'border-danger-200 bg-danger-50 text-[#B42318]'}`}>
                                        {status.is_intake_active ? 'Unlocked' : 'Locked'} · Public portal: {status.isOpen ? 'Open' : 'Closed'}
                                    </span>
                                </div>
                                <p className="mt-4 font-body text-[14px] leading-relaxed text-[#566176]">
                                    Locking closes the Application Portal and prevents new submissions. Unlocking allows access during the configured application window.
                                </p>
                            </div>

                            <div className="mt-6 border-t border-muted pt-5">
                                <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => saveSettings({ is_intake_active: !status.is_intake_active }, status.is_intake_active ? 'Application Portal locked. New submissions are blocked.' : 'Application Portal unlocked. Application dates still apply.')}
                                    className="inline-flex items-center gap-2 rounded-lg bg-[#0B2A4A] px-5 py-2.5 font-ui text-[13.5px] font-bold text-white hover:opacity-95 disabled:opacity-50 transition-opacity"
                                >
                                    {busy ? <SpinnerGap size={18} className="animate-spin" /> : status.is_intake_active ? <Lock size={18} /> : <LockOpen size={18} />}
                                    {busy ? 'Saving…' : status.is_intake_active ? 'Lock Application Portal' : 'Unlock Application Portal'}
                                </button>
                            </div>
                        </section>

                        {/* Right Card: Application Window (Submission date range) */}
                        <form onSubmit={saveDates} className="card-surface rounded-xl p-6 flex flex-col justify-between h-full">
                            <div>
                                <div className="flex items-start gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-brand-50 text-[#0B2A4A] flex items-center justify-center shrink-0">
                                        <Calendar size={20} />
                                    </div>
                                    <div>
                                        <h2 className="font-ui text-[17px] font-bold text-[#0B2A4A]">Submission date range</h2>
                                        <p className="mt-0.5 font-body italic text-[13px] text-[#566176]">
                                            Philippine time (UTC+8). Opens at 12:00 AM on the start date and closes at the end of the end date.
                                        </p>
                                    </div>
                                </div>

                                {dateError && <p role="alert" className="mt-4 font-body text-[13px] text-[#B42318]">{dateError}</p>}

                                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <FloatingLabelInput label="Start date" type="date" value={startDate} onChange={event => setStartDate(event.target.value)} required disabled={busy} />
                                    <FloatingLabelInput label="End date" type="date" value={endDate} min={startDate || undefined} onChange={event => setEndDate(event.target.value)} error={dateError} required disabled={busy} />
                                </div>
                            </div>

                            <div className="mt-6 border-t border-muted pt-5">
                                <button
                                    type="submit"
                                    disabled={busy}
                                    className="inline-flex items-center gap-2 rounded-lg bg-[#0B2A4A] px-5 py-2.5 font-ui text-[13.5px] font-bold text-white hover:opacity-95 disabled:opacity-50 transition-opacity"
                                >
                                    {busy ? 'Saving…' : 'Save Submission Dates'}
                                </button>
                            </div>
                        </form>
                    </div>
                )}
            </main>
        </AdminLayout>
    );
}

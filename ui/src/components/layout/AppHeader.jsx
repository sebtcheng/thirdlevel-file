import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CaretDown, Funnel, Gear, List, Moon, SignOut } from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext';

const initialsOf = (user) => {
    const first = (user?.first_name || '').trim()[0] || '';
    const last = (user?.last_name || '').trim()[0] || '';
    return (first + last).toUpperCase() || 'U';
};

// Global header: blue/gold/red accent strip, product branding on the left, session user menu on the right.
const AppHeader = ({ isNavigationOpen = false, onToggleNavigation, pageTitle, pageSubtitle, onToggleFilters, isFilterOpen = false, activeFilterCount = 0 }) => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [open, setOpen] = useState(false);
    const menuRef = useRef(null);

    useEffect(() => {
        const onDown = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false);
        };
        document.addEventListener('mousedown', onDown);
        return () => document.removeEventListener('mousedown', onDown);
    }, []);

    const fullName = [user?.first_name, user?.last_name].filter(Boolean).join(' ') || 'System Admin';

    return (
        <header className="relative z-[110] shrink-0 border-b border-[#0B2A4A]/10 bg-white shadow-[0_4px_20px_rgba(11,42,74,0.08)]">
            <div className="flex h-[3px]" aria-hidden="true">
                <span className="flex-1 bg-brand-700" />
                <span className="flex-1 bg-gold" />
                <span className="flex-1 bg-danger-600" />
            </div>
            <div className="flex items-center justify-between gap-4 px-4 py-3 md:px-6">
                <div className="flex min-w-0 items-center gap-3">
                    {onToggleNavigation && (
                        <button type="button" onClick={onToggleNavigation}
                            aria-label={isNavigationOpen ? 'Close navigation menu' : 'Open navigation menu'}
                            aria-expanded={isNavigationOpen} aria-controls="admin-sidebar"
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-brand-800 hover:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-700 lg:hidden">
                            <List size={22} />
                        </button>
                    )}
                    {pageTitle ? (
                        <div className="min-w-0">
                            <p className="truncate font-title text-[20px] font-bold leading-tight text-[#0B2A4A]">{pageTitle}</p>
                            {pageSubtitle ? (
                                <p className="truncate font-body text-[13px] italic leading-tight text-[#566176]">{pageSubtitle}</p>
                            ) : null}
                        </div>
                    ) : null}
                </div>

                <div className="flex items-center gap-3">
                    {onToggleFilters && (
                        <button
                            type="button"
                            onClick={onToggleFilters}
                            title="Filters"
                            aria-label="Open filters"
                            aria-expanded={isFilterOpen}
                            className={`relative flex h-9 w-9 items-center justify-center rounded-lg border transition-colors ${isFilterOpen ? 'border-[#0B2A4A] bg-[#0B2A4A] text-white' : 'border-[#0B2A4A]/15 bg-white/70 text-[#566176] hover:bg-[#0B2A4A]/5 hover:text-[#0B2A4A]'}`}
                        >
                            <Funnel size={18} />
                            {activeFilterCount > 0 && (
                                <span
                                    aria-label={`${activeFilterCount} active filters`}
                                    className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#B42318] px-1 font-ui text-[10px] font-bold leading-none text-white"
                                >
                                    {activeFilterCount}
                                </span>
                            )}
                        </button>
                    )}
                    <button
                        type="button"
                        disabled
                        title="Dark mode is not available yet"
                        aria-label="Theme toggle (dark mode not available yet)"
                        className="flex h-9 w-9 cursor-not-allowed items-center justify-center rounded-lg border border-[#0B2A4A]/15 bg-white/70 text-[#566176] opacity-70"
                    >
                        <Moon size={18} />
                    </button>
                    <span className="hidden h-6 w-px bg-muted sm:block" aria-hidden="true" />
                    <div
                        className="relative"
                        ref={menuRef}
                        onPointerEnter={(e) => { if (e.pointerType === "mouse") setOpen(true); }}
                        onPointerLeave={(e) => { if (e.pointerType === "mouse") setOpen(false); }}
                    >
                        <button
                            type="button"
                            onClick={() => setOpen((v) => !v)}
                            aria-haspopup="menu"
                            aria-expanded={open}
                            className="flex items-center gap-3 rounded-md px-1 py-1 hover:bg-brand-50"
                        >
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0B2A4A] text-[13px] font-semibold text-white">
                                {initialsOf(user)}
                            </span>
                            <span className="hidden min-w-0 text-left md:block">
                                <span className="block truncate font-ui text-[14px] font-bold leading-tight text-[#0B2A4A]">{fullName}</span>
                                <span className="block truncate font-body text-[12.5px] leading-tight text-[#566176]">{user?.role || 'Central Office'}</span>
                            </span>
                            <CaretDown size={14} className={`text-[#566176] transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
                        </button>
                        {open ? (
                            <div className="absolute right-0 top-full w-48 pt-2">
                            <div role="menu" className="ui-pop-in rounded-md border border-muted bg-white py-1 shadow-md">
                                <button type="button" role="menuitem" onClick={() => { setOpen(false); navigate('/settings'); }} className="flex w-full items-center gap-2 px-3 py-2 text-left text-[15px] text-heading hover:bg-brand-50">
                                    <Gear size={16} /> Settings
                                </button>
                                <button type="button" role="menuitem" onClick={() => { setOpen(false); logout(); }} className="flex w-full items-center gap-2 px-3 py-2 text-left text-[15px] text-danger-700 hover:bg-danger-50">
                                    <SignOut size={16} /> Sign out
                                </button>
                            </div>
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>
        </header>
    );
};

export default AppHeader;

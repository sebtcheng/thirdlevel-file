// Force HMR
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { House as FiHome, Users as FiUsers, SignOut as FiLogOut, CaretLeft as FiChevronLeft, CaretRight as FiChevronRight, List as FiMenu, X as FiX, Gear as FiSettings, Medal as FiAward, CheckCircle as FiCheckCircle, SquaresFour as FiGrid, Briefcase as FiBriefcase } from '@phosphor-icons/react';
import { useAuth } from '../context/AuthContext';
import newLogo from '../assets/timon_logo.jpg';

const AdminSidebar = ({ isMobileOpen, setIsMobileOpen }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();

    // Hover State
    const [isHovered, setIsHovered] = useState(false);
    const sidebarCollapsed = !isHovered;




    // Close mobile menu when navigating
    useEffect(() => {
        setIsMobileOpen(false);
    }, [location.pathname, setIsMobileOpen]);

    // Close the mobile drawer with Escape.
    useEffect(() => {
        if (!isMobileOpen) return undefined;
        const onKeyDown = (event) => {
            if (event.key === 'Escape') setIsMobileOpen(false);
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [isMobileOpen, setIsMobileOpen]);

    return (
        <>
            {/* Desktop Spacer */}
            <div className="hidden lg:block w-[68px] shrink-0" />

            {/* Mobile Overlay */}
            {isMobileOpen && (
                <div
                    className="lg:hidden fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[90] ui-fade-in"
                    onClick={() => setIsMobileOpen(false)}
                />
            )}

            {/* Sidebar Container */}
            <div
                id="admin-sidebar"
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                className={`fixed top-0 bottom-0 left-0 z-[120] flex shrink-0 flex-col bg-white border-r border-[#0B2A4A]/10 shadow-[4px_0_24px_rgba(11,42,74,0.16)] transition-all duration-200 transform 
                ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'} 
                lg:translate-x-0 
                ${sidebarCollapsed ? 'w-[280px] lg:w-[68px]' : 'w-[280px]'}`
                }>
                <div className="flex h-[3px] w-full shrink-0" aria-hidden="true">
                    <span className="flex-1 bg-brand-700" />
                    <span className="flex-1 bg-gold" />
                    <span className="flex-1 bg-danger-600" />
                </div>



                {/* Mobile Close Button */}
                <button
                    type="button"
                    onClick={() => setIsMobileOpen(false)}
                    aria-label="Close navigation menu"
                    aria-controls="admin-sidebar"
                    aria-expanded={isMobileOpen}
                    title="Collapse navigation"
                    className="lg:hidden absolute right-2 top-5 w-11 h-11 rounded-md flex items-center justify-center text-[#566176] hover:bg-[#0B2A4A]/5 hover:text-[#0B2A4A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#0B2A4A] transition-colors"
                >
                    <FiChevronLeft size={22} />
                </button>

                {/* LOGO & BRANDING */}
                <div className={`pt-4 pb-4 mb-4 border-b border-[#0B2A4A]/10 flex items-center ${sidebarCollapsed ? 'px-5 lg:justify-center lg:px-2' : 'px-5 justify-start'}`}>
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-white border border-[#0B2A4A]/10 flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
                            <img src={newLogo} alt="TIMON Logo" className="w-8 h-8 object-contain" />
                        </div>
                        <div className={`min-w-0 overflow-hidden transition-all duration-300 ${sidebarCollapsed ? 'lg:w-0 lg:h-0 lg:opacity-0' : 'w-auto opacity-100'}`}>
                            <p className="font-title text-[15px] font-bold leading-tight text-[#0B2A4A]">TIMON Dashboard</p>
                            <p className="font-body text-[11px] italic leading-tight text-[#566176] mt-0.5">Performance &amp; Monitoring Control Center</p>
                        </div>
                    </div>
                </div>

                <nav className={`flex flex-col gap-2 flex-1 ${sidebarCollapsed ? 'px-5 lg:px-2' : 'px-5'}`}>
                    <button
                        onClick={() => navigate('/home')}
                        title="Executive Dashboard"
                        className={`relative flex items-center gap-3.5 py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition-all duration-150 ${sidebarCollapsed ? 'lg:justify-center lg:px-0 px-4' : 'px-4'} ${location.pathname === '/home' ? 'bg-[#0B2A4A]/[0.08] border border-[#0B2A4A]/10 text-[#0B2A4A] shadow-sm' : 'border border-transparent text-[#566176] hover:bg-[#0B2A4A]/[0.05] hover:text-[#0B2A4A]'}`}
                    >
                        {location.pathname === '/home' && <span className="absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full bg-[#E0A800]" aria-hidden="true" />}
                        <FiGrid size={18} className="shrink-0" />
                        <span className={`whitespace-nowrap overflow-hidden transition-all duration-200 ${sidebarCollapsed ? 'lg:w-0 lg:opacity-0' : 'w-auto opacity-100'}`}>Executive Dashboard</span>
                    </button>
                    <button
                        onClick={() => navigate('/officials-registry')}
                        title="Personnel Registry"
                        className={`relative flex items-center gap-3.5 py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition-all duration-150 ${sidebarCollapsed ? 'lg:justify-center lg:px-0 px-4' : 'px-4'} ${location.pathname === '/officials-registry' && !location.search.includes('status=For%20Approval') && !location.search.includes('status=Applications') ? 'bg-[#0B2A4A]/[0.08] border border-[#0B2A4A]/10 text-[#0B2A4A] shadow-sm' : 'border border-transparent text-[#566176] hover:bg-[#0B2A4A]/[0.05] hover:text-[#0B2A4A]'}`}
                    >
                        {location.pathname === '/officials-registry' && !location.search.includes('status=For%20Approval') && !location.search.includes('status=Applications') && <span className="absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full bg-[#E0A800]" aria-hidden="true" />}
                        <FiUsers size={18} className="shrink-0" />
                        <span className={`whitespace-nowrap overflow-hidden transition-all duration-200 ${sidebarCollapsed ? 'lg:w-0 lg:opacity-0' : 'w-auto opacity-100'}`}>Personnel Registry</span>
                    </button>
                    <button
                        onClick={() => navigate('/officials-registry?status=For%20Approval')}
                        title="Pending Approvals"
                        className={`relative flex items-center gap-3.5 py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition-all duration-150 ${sidebarCollapsed ? 'lg:justify-center lg:px-0 px-4' : 'px-4'} ${location.search.includes('status=For%20Approval') ? 'bg-[#0B2A4A]/[0.08] border border-[#0B2A4A]/10 text-[#0B2A4A] shadow-sm' : 'border border-transparent text-[#566176] hover:bg-[#0B2A4A]/[0.05] hover:text-[#0B2A4A]'}`}
                    >
                        {location.search.includes('status=For%20Approval') && <span className="absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full bg-[#E0A800]" aria-hidden="true" />}
                        <FiCheckCircle size={18} className="shrink-0" />
                        <span className={`whitespace-nowrap overflow-hidden transition-all duration-200 ${sidebarCollapsed ? 'lg:w-0 lg:opacity-0' : 'w-auto opacity-100'}`}>Pending Approvals</span>
                    </button>
                    <button
                        onClick={() => navigate('/officials-registry?status=Applications')}
                        title="TIMON Applications"
                        className={`relative flex items-center gap-3.5 py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition-all duration-150 ${sidebarCollapsed ? 'lg:justify-center lg:px-0 px-4' : 'px-4'} ${location.search.includes('status=Applications') ? 'bg-[#0B2A4A]/[0.08] border border-[#0B2A4A]/10 text-[#0B2A4A] shadow-sm' : 'border border-transparent text-[#566176] hover:bg-[#0B2A4A]/[0.05] hover:text-[#0B2A4A]'}`}
                    >
                        {location.search.includes('status=Applications') && <span className="absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full bg-[#E0A800]" aria-hidden="true" />}
                        <FiBriefcase size={18} className="shrink-0" />
                        <span className={`whitespace-nowrap overflow-hidden transition-all duration-200 ${sidebarCollapsed ? 'lg:w-0 lg:opacity-0' : 'w-auto opacity-100'}`}>TIMON Applications</span>
                    </button>
                    {['Central Office', 'Admin', 'Super User', 'Personnel Admin'].includes(user?.role) && (
                        <button
                            onClick={() => navigate('/control-center')}
                            title="Control Center"
                            className={`relative flex items-center gap-3.5 py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition-all duration-150 ${sidebarCollapsed ? 'lg:justify-center lg:px-0 px-4' : 'px-4'} ${location.pathname === '/control-center' ? 'bg-[#0B2A4A]/[0.08] border border-[#0B2A4A]/10 text-[#0B2A4A] shadow-sm' : 'border border-transparent text-[#566176] hover:bg-[#0B2A4A]/[0.05] hover:text-[#0B2A4A]'}`}
                        >
                            {location.pathname === '/control-center' && <span className="absolute left-0 top-2.5 bottom-2.5 w-1 rounded-r-full bg-[#E0A800]" aria-hidden="true" />}
                            <FiSettings size={18} className="shrink-0" />
                            <span className={`whitespace-nowrap overflow-hidden transition-all duration-200 ${sidebarCollapsed ? 'lg:w-0 lg:opacity-0' : 'w-auto opacity-100'}`}>Control Center</span>
                        </button>
                    )}
                </nav>

                <div className={`border-t border-[#0B2A4A]/10 mt-auto flex flex-col gap-4 ${sidebarCollapsed ? 'lg:p-3 p-6' : 'p-6'}`}>
                    <div className={`overflow-hidden transition-all duration-300 ${sidebarCollapsed ? 'lg:h-0 lg:opacity-0' : 'h-6 opacity-100'}`}>
                        <p className="text-[9px] font-black text-[#566176] uppercase tracking-[0.2em] text-center whitespace-nowrap">Department of Education</p>
                    </div>
                </div>
            </div>
        </>
    );
};

export default AdminSidebar;

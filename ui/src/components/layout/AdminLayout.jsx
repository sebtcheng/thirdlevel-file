import { useState } from 'react';
import AdminSidebar from '../AdminSidebar';
import AppHeader from './AppHeader';
import AppFooter from './AppFooter';

// Admin shell: full-width header on top, sidebar and content below, footer at the end of the scrolling content.
const AdminLayout = ({ children, pageTitle, pageSubtitle, onToggleFilters, isFilterOpen = false, activeFilterCount = 0 }) => {
    const [isMobileOpen, setIsMobileOpen] = useState(false);
    return (
    <div className="aurora-canvas flex h-screen overflow-hidden">
        <AdminSidebar isMobileOpen={isMobileOpen} setIsMobileOpen={setIsMobileOpen} />
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
            <AppHeader
                isNavigationOpen={isMobileOpen}
                onToggleNavigation={() => setIsMobileOpen(open => !open)}
                pageTitle={pageTitle}
                pageSubtitle={pageSubtitle}
                onToggleFilters={onToggleFilters}
                isFilterOpen={isFilterOpen}
                activeFilterCount={activeFilterCount}
            />
            <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
                <div className="flex flex-1 flex-col">{children}</div>
            </div>
            <AppFooter />
        </div>
    </div>
);
};

export default AdminLayout;

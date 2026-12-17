export const normalizeRole = (role) => {
    if (!role) return null;
    return role
        .split(/[_\s]+/)
        .map(word => {
            if (word.toLowerCase() === 'deped') return 'DepEd';
            if (word.toLowerCase() === 'efd') return 'EFD';
            if (word.toLowerCase() === 'hrodi') return 'HRODI';
            return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
        })
        .join(' ');
};

const ADMIN_PAGES = ['/home', '/officials-registry', '/control-center', '/notable-achievements', '/settings', '/admin', '/main-dashboard'];

// Whether the login page should act as the Central Office (admin) login. Landing page buttons say so
// in location.state.isCO; after signing out or opening an admin link only the return URL is known.
export const isAdminPortalLogin = (location) => {
    if (typeof location?.state?.isCO === 'boolean') return location.state.isCO;
    const params = new URLSearchParams(location?.search || '');
    const target = params.get('returnUrl') || params.get('redirect') || location?.state?.redirectTo || location?.state?.returnUrl || '';
    const path = String(target).split(/[?#]/)[0];
    return ADMIN_PAGES.some(page => path === page || path.startsWith(`${page}/`));
};

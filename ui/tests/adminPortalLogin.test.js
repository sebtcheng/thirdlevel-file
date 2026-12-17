import { describe, it, expect } from 'vitest';
import { isAdminPortalLogin } from '../src/utils/roleUtils.js';

const from = (url, state) => ({ search: `?returnUrl=${encodeURIComponent(url)}&redirect=${encodeURIComponent(url)}`, state });

describe('isAdminPortalLogin', () => {
  it('follows the landing page button when it says which portal was chosen', () => {
    expect(isAdminPortalLogin({ search: '', state: { isCO: true } })).toBe(true);
    expect(isAdminPortalLogin(from('/home', { isCO: false }))).toBe(false);
  });

  it('is the admin login after signing out of, or opening a link to, an admin page', () => {
    ['/home', '/officials-registry?status=Applications', '/control-center', '/settings', '/admin/records/applications']
      .forEach(url => expect(isAdminPortalLogin(from(url, { redirectTo: url }))).toBe(true));
  });

  it('stays the applicant login for applicant pages, look-alike paths and a plain /login', () => {
    ['/timon-applications', '/official-profiling', '/homepage'].forEach(url => expect(isAdminPortalLogin(from(url))).toBe(false));
    expect(isAdminPortalLogin({ search: '', state: null })).toBe(false);
  });
});

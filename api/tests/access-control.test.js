import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import jwt from 'jsonwebtoken';

const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock('../src/config/db.js', () => ({
  default: { query, connect: async () => ({ query, release: () => {} }), on: () => {} },
  initDB: vi.fn()
}));
vi.stubEnv('JWT_SECRET', 'access-control-test');

const OWNER = 'owner@example.test';
const PROFILE = '/api/third-level/official-profiling';
const REGISTRY = '/api/third-level/officials-registry';
const token = (role, email) => jwt.sign({ uid: 'x', role, email }, 'access-control-test');

let server;
let base;
beforeAll(async () => {
  const { default: app } = await import('../src/app.js');
  await new Promise((resolve) => { server = app.listen(0, '127.0.0.1', resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
});
afterAll(() => new Promise((resolve) => server.close(resolve)));

// Every record belongs to OWNER; GOODCODE is the only administrator code.
beforeEach(() => {
  query.mockReset();
  query.mockImplementation(async (sql, params) => {
    if (/FROM authorization_codes/.test(sql)) {
      const role = { GOODCODE: 'CO_PD', APPCODE: 'Third Level Applicant' }[params[0]];
      return { rows: role ? [{ role }] : [] };
    }
    if (/^SELECT email FROM/.test(sql)) return { rows: [{ email: OWNER }] };
    return { rows: [], rowCount: 1 };
  });
});

const call = (method, path, { as, body } = {}) => fetch(base + path, {
  method,
  headers: { ...(as && { Authorization: `Bearer ${as}` }), ...(body && { 'Content-Type': 'application/json' }) },
  body: body && JSON.stringify(body)
});
const wrote = () => query.mock.calls.filter(([sql]) => /^\s*(INSERT|UPDATE|DELETE)/i.test(sql));

describe('profile access', () => {
  const stranger = token('TLO Applicant', 'stranger@example.test');
  const routes = [
    ['GET', `${PROFILE}/by-email?email=${OWNER}`],
    ['GET', `${PROFILE}/TLO-0019/profile`],
    ['GET', `${PROFILE}/TLO-2026-0001/profile`],
    ['PUT', `${PROFILE}/TLO-0019/profile`, { permanent_address: 'X' }],
    ['POST', `${PROFILE}/TLO-0019/upload/pds`],
    ['GET', `${PROFILE}/TLO-0019/career-path`],
    ['POST', `${PROFILE}/initialize`, { email: OWNER }]
  ];

  it.each(routes)('%s %s is refused for another person', async (method, path, body) => {
    const res = await call(method, path, { as: stranger, body });
    expect(res.status).toBe(403);
    expect(wrote()).toEqual([]);
  });

  it.each(routes)('%s %s needs a login', async (method, path, body) => {
    expect((await call(method, path, { body })).status).toBe(401);
  });

  it.each([
    ['the owner', token('TLO Applicant', 'Owner@Example.test')],
    ['an administrator', token('Central Office', 'admin@example.test')],
    ['a regional administrator', token('RO HRMO', 'region@example.test')]
  ])('lets %s through', async (_who, as) => {
    for (const [method, path, body] of routes) {
      expect((await call(method, path, { as, body })).status, `${method} ${path}`).not.toBe(403);
    }
  });

  it('never matches a login without an email to a record without an email', async () => {
    query.mockResolvedValue({ rows: [{ email: '' }] });
    const res = await call('GET', `${PROFILE}/TLO-0019/profile`, { as: token('User', '') });
    expect(res.status).toBe(403);
  });
});

describe('administrator-only data', () => {
  it.each([
    ['GET', `${REGISTRY}/officials-kpi-summary`],
    ['GET', `${REGISTRY}/active-officials`],
    ['GET', `${REGISTRY}/position-incumbents?position_title=X`],
    ['GET', `${REGISTRY}/officials/TLO-0019/last-vacate-update`],
    ['POST', '/api/third-level/notable-achievements/notable-achievements'],
    ['PUT', '/api/third-level/notable-achievements/notable-achievements/1'],
    ['DELETE', '/api/third-level/notable-achievements/notable-achievements/1']
  ])('%s %s is refused for an applicant', async (method, path) => {
    expect((await call(method, path, { as: token('TLO Applicant', OWNER) })).status).toBe(403);
    expect(query).not.toHaveBeenCalled();
  });
});

describe('administrator registration', () => {
  const register = (extra) => call('POST', '/api/auth/register-user', {
    body: { email: 'new@example.test', password: 'Test-12345', firstName: 'Test', lastName: 'Person', ...extra }
  });

  it.each([
    [{ role: 'Central Office', isCO: true }],
    [{ role: 'Central Office', isCO: true, authCode: 'WRONG' }],
    [{ role: 'Central Office', isCO: true, authCode: 'APPCODE' }],
    [{ role: 'Super User' }],
    [{ role: 'RO HRMO' }]
  ])('refuses %j', async (extra) => {
    expect((await register(extra)).status).toBe(403);
    expect(wrote()).toEqual([]);
  });

  it('takes the role from the code, not from the request', async () => {
    query.mockImplementation(async (sql) => {
      if (/FROM authorization_codes/.test(sql)) return { rows: [{ role: 'CO_PD' }] };
      if (/max_num/.test(sql)) return { rows: [{ max_num: 1 }] };
      return { rows: [] };
    });
    const res = await register({ role: 'Super User', authCode: 'goodcode' });
    expect(res.status).toBe(200);
    expect((await res.json()).user.role).toBe('Central Office');
  });
});

describe('settings with two accounts on one email', () => {
  const accountUpdate = () => query.mock.calls.find(([sql]) => /UPDATE tlo_users/.test(sql))[0];
  const save = (role) => call('PUT', '/api/auth/user/settings', { as: token(role, OWNER), body: { firstName: 'New' } });

  it('keeps an applicant away from the administrator account', async () => {
    await save('TLO Applicant');
    expect(accountUpdate()).toContain('role <> ALL(');
  });
  it('leaves administrators unrestricted', async () => {
    await save('Central Office');
    expect(accountUpdate()).not.toContain('role <> ALL(');
  });
});

import pool from '../../config/db.js';
import { isAdmin } from '../../middleware/requireAdmin.js';

const normalize = (email) => (typeof email === 'string' ? email.trim().toLowerCase() : '');
const deny = (res) => res.status(403).json({ success: false, error: 'You can only access your own profile.' });

// Ownership is by email, not by ID: one person can hold several records (concurrent positions)
// and an ID can pass to a new official while an old login is still valid.
const isOwnEmail = (user, email) => {
  const own = normalize(user?.email);
  return own !== '' && own === normalize(email);
};

// For routes that name the person by email, given by pickEmail(req).
export const requireOwnEmail = (pickEmail) => (req, res, next) => {
  const email = pickEmail(req);
  // A missing email is left to the handler, which answers 400.
  if (!email || isAdmin(req.user) || isOwnEmail(req.user, email)) return next();
  return deny(res);
};

// For /:TLOid routes: administrators pass; anyone else must own the record.
export const requireProfileAccess = async (req, res, next) => {
  if (isAdmin(req.user)) return next();
  const { TLOid } = req.params;
  const isMasterlist = !TLOid.startsWith('APP-') && !(TLOid.startsWith('TLO-') && TLOid.split('-').length > 2);
  try {
    const { rows } = await pool.query(
      isMasterlist
        ? 'SELECT email FROM third_level_official_masterlist WHERE "TLOid" = $1'
        : 'SELECT email FROM third_level_officials_profiling_application WHERE app_TLOid = $1',
      [TLOid]
    );
    if (rows.length > 0 && rows.every(row => isOwnEmail(req.user, row.email))) return next();
    return deny(res);
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
};

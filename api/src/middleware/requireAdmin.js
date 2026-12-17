// Every role that counts as an administrator, including the older spellings still stored on some accounts.
export const ADMIN_ROLES = [
  'Central Office',
  'Personnel Admin',
  'Admin',
  'Super User',
  'Regional Office',
  'School Division Office',
  'RO HRMO',
  'SDO HRMO',
  'CO_PD',
  'RO_HRMO',
  'SDO_HRMO'
];

export const isAdmin = (user) => ADMIN_ROLES.includes(user?.role);

// Use after authMiddleware on routes that only administrators may call.
export default function requireAdmin(req, res, next) {
  if (!isAdmin(req.user)) return res.status(403).json({ success: false, error: 'Access denied.' });
  next();
}

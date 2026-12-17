import pool from '../../config/db.js';

const ROLE_NAMES = {
  CO_PD: 'Central Office',
  RO_HRMO: 'Regional Office',
  SDO_HRMO: 'School Division Office',
  'Third Level Applicant': 'TLO Applicant'
};

// Returns the role an active authorization code grants, or null when the code is not valid.
export const findAuthCodeRole = async (code) => {
  if (typeof code !== 'string' || !code.trim()) return null;
  const { rows } = await pool.query(
    'SELECT role FROM authorization_codes WHERE code = $1 AND is_active = TRUE',
    [code.toUpperCase().trim()]
  );
  if (rows.length === 0) return null;
  return ROLE_NAMES[rows[0].role] || rows[0].role;
};

export const checkAuthCode = async (req, res) => {
  const { code } = req.query;
  if (!code) return res.status(400).json({ error: 'code required' });

  try {
    const role = await findAuthCodeRole(code);
    if (!role) return res.json({ valid: false });

    res.json({ valid: true, role });
  } catch (err) {
    console.error('[NexusGate] Failed to check authorization code:', err.message);
    res.status(500).json({ error: err.message });
  }
};

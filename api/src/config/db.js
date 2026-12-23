import pg from 'pg';
import dotenv from 'dotenv';
import { resolveEnvPath } from './envPath.js';
import { instrumentPool } from '../devtools/pg-pool-instrument.ts';

dotenv.config({ path: resolveEnvPath() });

// Return DATE columns as 'YYYY-MM-DD'. By default pg builds a Date at local midnight, which becomes the
// previous day once sent as UTC JSON from a Philippine-time server, and each profile save stored that day.
pg.types.setTypeParser(pg.types.builtins.DATE, value => value);

const pool = new pg.Pool(process.env.DATABASE_URL ? {
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL.includes('azure') ? { rejectUnauthorized: false } : false,
  max: parseInt(process.env.DB_POOL_MAX || '20', 10),
  idleTimeoutMillis: parseInt(process.env.DB_POOL_IDLE_TIMEOUT || '30000', 10),
  connectionTimeoutMillis: parseInt(process.env.DB_POOL_CONN_TIMEOUT || '10000', 10),
} : {
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'insighted_standalone',
  password: process.env.DB_PASSWORD || 'root',
  port: process.env.DB_PORT || 5432,
  max: parseInt(process.env.DB_POOL_MAX || '20', 10),
  idleTimeoutMillis: parseInt(process.env.DB_POOL_IDLE_TIMEOUT || '30000', 10),
  connectionTimeoutMillis: parseInt(process.env.DB_POOL_CONN_TIMEOUT || '10000', 10),
});

instrumentPool(pool);

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

/**
 * Returns sanitized, credential-free database connection metadata for startup logs.
 * @param {Record<string, string | undefined>} [env]
 */
export const getDatabaseConnectionSummary = (env = process.env) => {
  if (env.DATABASE_URL) {
    try {
      const u = new URL(env.DATABASE_URL);
      const host = u.hostname || 'localhost';
      const port = String(u.port || 5432);
      const database = u.pathname.replace(/^\//, '') || 'postgres';
      const locality = LOCAL_HOSTS.has(host.toLowerCase()) || host.startsWith('/') ? 'LOCAL' : 'REMOTE';
      const sslMode = u.searchParams.get('sslmode')?.toLowerCase();
      const sslEnabled =
        host.toLowerCase().includes('azure') ||
        ['require', 'verify-ca', 'verify-full'].includes(sslMode) ||
        env.DB_SSL === 'true';
      const ssl = sslEnabled ? 'ON' : 'OFF';
      return {
        database,
        host,
        port,
        locality,
        source: 'DATABASE_URL',
        ssl,
        formatted: `${database} @ ${host}:${port} [${locality}] (SSL: ${ssl}, via DATABASE_URL)`,
      };
    } catch {
      return {
        database: 'unknown',
        host: 'unknown',
        port: '5432',
        locality: 'UNKNOWN',
        source: 'DATABASE_URL',
        ssl: 'UNKNOWN',
        formatted: 'DATABASE_URL (unparseable)',
      };
    }
  }

  const host = env.DB_HOST || env.PGHOST || 'localhost';
  const port = String(env.DB_PORT || env.PGPORT || 5432);
  const database = env.DB_NAME || env.PGDATABASE || 'insighted_standalone';
  const source = env.DB_HOST || env.DB_NAME || env.DB_PORT ? 'DB_*' : env.PGHOST || env.PGDATABASE || env.PGPORT ? 'PG*' : 'default';
  const locality = LOCAL_HOSTS.has(host.toLowerCase()) || host.startsWith('/') ? 'LOCAL' : 'REMOTE';
  const ssl = env.DB_SSL === 'true' || host.toLowerCase().includes('azure') ? 'ON' : 'OFF';

  return {
    database,
    host,
    port,
    locality,
    source,
    ssl,
    formatted: `${database} @ ${host}:${port} [${locality}] (SSL: ${ssl}, via ${source})`,
  };
};

pool.on('connect', () => {
  const summary = getDatabaseConnectionSummary();
  console.log(`[Database] Connection established successfully -> ${summary.formatted}`);
});

pool.on('error', (err) => {
  console.error('[Database] Connection error:', err);
});

// Describes the DB target for logs. Never includes the password.
const describeDbTarget = () => {
  try {
    if (process.env.DATABASE_URL) {
      const u = new URL(process.env.DATABASE_URL);
      return `${decodeURIComponent(u.username)}@${u.hostname}:${u.port || 5432}/${u.pathname.slice(1)}`;
    }
  } catch {
    return 'DATABASE_URL (unparseable)';
  }
  return `${process.env.DB_USER || 'postgres'}@${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 5432}/${process.env.DB_NAME || 'insighted_standalone'}`;
};

// Startup health check: throws a clear error if the DB is unreachable or rejects the credentials.
export const verifyDbConnection = async () => {
  try {
    await pool.query('SELECT 1');
  } catch (err) {
    const hint = err.code === '28P01'
      ? 'Postgres rejected the username/password. Fix DATABASE_URL (or DB_USER/DB_PASSWORD) in the root .env, URL-encoding special characters in the password.'
      : err.code === '3D000'
        ? 'The database does not exist. Create it or fix the database name in .env.'
        : 'Check that Postgres is running and the host/port in .env are correct.';
    throw new Error(`Database connection failed for ${describeDbTarget()} [${err.code || 'no-code'}]: ${err.message}. ${hint}`, { cause: err });
  }
};

export const initDB = async () => {
  try {
    // Legacy tables may not exist yet (fresh databases, test runners). Only patch the ones that do,
    // so initialization can continue and create the current schema instead of aborting here.
    await pool.query(`
      DO $$
      BEGIN
        IF to_regclass('public.third_level_officials_updates') IS NOT NULL THEN
          ALTER TABLE third_level_officials_updates ADD COLUMN IF NOT EXISTS remarks TEXT;
        END IF;
        IF to_regclass('public.tlo_users') IS NOT NULL THEN
          ALTER TABLE tlo_users ADD COLUMN IF NOT EXISTS assigned_region TEXT;
          ALTER TABLE tlo_users ADD COLUMN IF NOT EXISTS assigned_division TEXT;
        END IF;
        IF to_regclass('public.third_level_official_masterlist') IS NOT NULL THEN
          ALTER TABLE third_level_official_masterlist ADD COLUMN IF NOT EXISTS designation TEXT;
        END IF;
        IF to_regclass('public.third_level_officials_profiling_application') IS NOT NULL THEN
          ALTER TABLE third_level_officials_profiling_application ADD COLUMN IF NOT EXISTS designation TEXT;
          ALTER TABLE third_level_officials_profiling_application ADD COLUMN IF NOT EXISTS applied_position VARCHAR(10);
          ALTER TABLE third_level_officials_profiling_application ADD COLUMN IF NOT EXISTS target_region VARCHAR(100);
          ALTER TABLE third_level_officials_profiling_application ADD COLUMN IF NOT EXISTS submission_timestamp TIMESTAMPTZ;
          ALTER TABLE third_level_officials_profiling_application ADD COLUMN IF NOT EXISTS evaluation_scores JSONB DEFAULT '{}'::jsonb;
          ALTER TABLE third_level_officials_profiling_application ADD COLUMN IF NOT EXISTS questionnaire_responses JSONB DEFAULT '{}'::jsonb;
        END IF;
      END
      $$;
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS pooling_configurations (
        id SERIAL PRIMARY KEY,
        is_intake_active BOOLEAN NOT NULL DEFAULT TRUE,
        intake_start_date TIMESTAMPTZ,
        intake_end_date TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    await pool.query(`
      INSERT INTO pooling_configurations (id, is_intake_active, intake_start_date, intake_end_date)
      VALUES (1, TRUE, NOW() - INTERVAL '1 day', NOW() + INTERVAL '60 days')
      ON CONFLICT (id) DO NOTHING;
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS applications (
        id SERIAL PRIMARY KEY,
        candidate_id TEXT,
        candidate_name TEXT,
        first_name TEXT,
        last_name TEXT,
        email TEXT,
        contact_number TEXT,
        applied_position VARCHAR(10) NOT NULL CHECK (applied_position IN ('RD', 'ARD', 'SDS', 'ASDS')),
        target_region VARCHAR(100) NOT NULL,
        submission_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        questionnaire_responses JSONB DEFAULT '{}'::jsonb,
        document_attachments JSONB DEFAULT '[]'::jsonb,
        evaluation_scores JSONB DEFAULT '{}'::jsonb,
        evaluation_notes TEXT,
        status VARCHAR(50) NOT NULL DEFAULT 'submitted',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    await pool.query(`
      ALTER TABLE applications ADD COLUMN IF NOT EXISTS qs_education_met BOOLEAN DEFAULT FALSE;
      ALTER TABLE applications ADD COLUMN IF NOT EXISTS qs_experience_met BOOLEAN DEFAULT FALSE;
      ALTER TABLE applications ADD COLUMN IF NOT EXISTS qs_training_met BOOLEAN DEFAULT FALSE;
      ALTER TABLE applications ADD COLUMN IF NOT EXISTS qs_eligibility_met BOOLEAN DEFAULT FALSE;
      ALTER TABLE applications ADD COLUMN IF NOT EXISTS overall_qualification_status VARCHAR(20) DEFAULT 'UNASSESSED';
      ALTER TABLE applications ALTER COLUMN overall_qualification_status SET DEFAULT 'UNASSESSED';
      UPDATE applications SET overall_qualification_status = 'UNASSESSED' WHERE overall_qualification_status IS NULL;
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS nsc_scores (
        id SERIAL PRIMARY KEY,
        application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
        evaluator_id VARCHAR(50) NOT NULL,
        evaluator_name VARCHAR(150),
        leadership NUMERIC(5,2) DEFAULT 0,
        experience NUMERIC(5,2) DEFAULT 0,
        education NUMERIC(5,2) DEFAULT 0,
        interview NUMERIC(5,2) DEFAULT 0,
        total NUMERIC(5,2) DEFAULT 0,
        notes TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT uq_nsc_scores_app_evaluator UNIQUE (application_id, evaluator_id)
      );
      CREATE INDEX IF NOT EXISTS idx_nsc_scores_application_id ON nsc_scores (application_id);
    `);
    await pool.query(`
      CREATE SCHEMA IF NOT EXISTS ref;
      CREATE TABLE IF NOT EXISTS ref.gmis_positions (
        id SERIAL PRIMARY KEY,
        position_title VARCHAR(255) NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    // Seed the reference list from whichever legacy source tables exist; fresh databases have neither.
    await pool.query(`
      DO $$
      DECLARE
        sources TEXT[] := '{}';
        seed_sql TEXT;
      BEGIN
        IF EXISTS (SELECT 1 FROM ref.gmis_positions) THEN
          RETURN;
        END IF;
        IF to_regclass('public.tlo_positions') IS NOT NULL THEN
          sources := array_append(sources, 'SELECT position_title FROM tlo_positions WHERE position_title IS NOT NULL AND TRIM(position_title) <> ''''');
        END IF;
        IF to_regclass('public.third_level_official_masterlist') IS NOT NULL THEN
          sources := array_append(sources, 'SELECT position_title FROM third_level_official_masterlist WHERE position_title IS NOT NULL AND TRIM(position_title) <> '''' AND position_title NOT ILIKE ''N/A''');
        END IF;
        IF array_length(sources, 1) IS NULL THEN
          RETURN;
        END IF;
        seed_sql := 'INSERT INTO ref.gmis_positions (position_title) SELECT DISTINCT UPPER(TRIM(position_title)) FROM ('
          || array_to_string(sources, ' UNION ')
          || ') src WHERE position_title IS NOT NULL ORDER BY 1';
        EXECUTE seed_sql;
      END
      $$;
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS application_periods (
        id SERIAL PRIMARY KEY,
        name VARCHAR(150) NOT NULL,
        start_date TIMESTAMPTZ,
        end_date TIMESTAMPTZ,
        is_active BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE UNIQUE INDEX IF NOT EXISTS uq_application_periods_single_active
        ON application_periods (is_active)
        WHERE is_active;
      INSERT INTO application_periods (name, start_date, end_date, is_active)
      SELECT
        'TIMON Executive Pooling Cycle 2026',
        COALESCE((SELECT intake_start_date FROM pooling_configurations ORDER BY id ASC LIMIT 1), NOW() - INTERVAL '1 day'),
        COALESCE((SELECT intake_end_date FROM pooling_configurations ORDER BY id ASC LIMIT 1), NOW() + INTERVAL '60 days'),
        TRUE
      WHERE NOT EXISTS (SELECT 1 FROM application_periods WHERE is_active = TRUE);
    `);
    await pool.query(`
      ALTER TABLE applications
        ADD COLUMN IF NOT EXISTS application_period_id INTEGER REFERENCES application_periods(id);
      DROP INDEX IF EXISTS uq_applications_candidate_period;
    `);
    await pool.query(`
      CREATE TABLE IF NOT EXISTS authorization_codes (
        id SERIAL PRIMARY KEY,
        code TEXT UNIQUE NOT NULL,
        role TEXT NOT NULL,
        is_active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    await pool.query(`
      
      INSERT INTO authorization_codes (code, role, is_active)
      VALUES 
        ($1, $2, TRUE),
        ($3, $4, TRUE)
      ON CONFLICT (code) DO UPDATE
      SET role = EXCLUDED.role,
          is_active = TRUE,
          updated_at = NOW();
    `, [
      (process.env.CO_AUTH_CODE || 'nVxCpLrTqWmK').toUpperCase().trim(),
      'Central Office',
      (process.env.APP_AUTH_CODE || 'mXqWpLsKdJfN').toUpperCase().trim(),
      'Third Level Applicant'
    ]);
    // Once a private Central Office code is set, it is the only one that works; older codes were public or guessable.
    if (process.env.CO_AUTH_CODE) {
      await pool.query(
        `UPDATE authorization_codes SET is_active = FALSE, updated_at = NOW()
         WHERE role IN ('Central Office', 'CO_PD') AND is_active = TRUE AND code <> $1`,
        [process.env.CO_AUTH_CODE.toUpperCase().trim()]
      );
    }
    console.log('[Database] Schema verified.');
  } catch (err) {
    console.warn('[Database] Initialization warning:', err.message);
  }
};

export default pool;

import { describe, it, expect } from 'vitest';
import { getDatabaseConnectionSummary } from '../src/config/db.js';

describe('getDatabaseConnectionSummary', () => {
  it('parses local DATABASE_URL and strips username, password, and query tokens', () => {
    const summary = getDatabaseConnectionSummary({
      DATABASE_URL: 'postgresql://admin_user:super_secret_pw@localhost:5432/insighted_standalone?token=abc123',
    });

    expect(summary).toEqual({
      database: 'insighted_standalone',
      host: 'localhost',
      port: '5432',
      locality: 'LOCAL',
      source: 'DATABASE_URL',
      ssl: 'OFF',
      formatted: 'insighted_standalone @ localhost:5432 [LOCAL] (SSL: OFF, via DATABASE_URL)',
    });
    expect(summary.formatted).not.toContain('admin_user');
    expect(summary.formatted).not.toContain('super_secret_pw');
    expect(summary.formatted).not.toContain('abc123');
  });

  it('parses remote Azure DATABASE_URL with SSL enabled and strips credentials', () => {
    const summary = getDatabaseConnectionSummary({
      DATABASE_URL: 'postgres://dbadmin:p%40ssw0rd@myserver.postgres.database.azure.com:5432/prod_db?sslmode=require',
    });

    expect(summary.locality).toBe('REMOTE');
    expect(summary.ssl).toBe('ON');
    expect(summary.database).toBe('prod_db');
    expect(summary.host).toBe('myserver.postgres.database.azure.com');
    expect(summary.formatted).not.toContain('dbadmin');
    expect(summary.formatted).not.toContain('p%40ssw0rd');
  });

  it('falls back to discrete DB_* and PG* variables', () => {
    const dbVars = getDatabaseConnectionSummary({
      DB_HOST: '127.0.0.1',
      DB_PORT: '5433',
      DB_NAME: 'local_test_db',
      DB_USER: 'secret_user',
      DB_PASSWORD: 'secret_password',
    });
    expect(dbVars.locality).toBe('LOCAL');
    expect(dbVars.source).toBe('DB_*');
    expect(dbVars.formatted).toBe('local_test_db @ 127.0.0.1:5433 [LOCAL] (SSL: OFF, via DB_*)');

    const pgVars = getDatabaseConnectionSummary({
      PGHOST: 'db.internal.example.com',
      PGPORT: '5432',
      PGDATABASE: 'staging_db',
    });
    expect(pgVars.locality).toBe('REMOTE');
    expect(pgVars.source).toBe('PG*');
    expect(pgVars.formatted).toBe('staging_db @ db.internal.example.com:5432 [REMOTE] (SSL: OFF, via PG*)');
  });
});

import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/config/db.js', () => ({ default: { query: vi.fn(), connect: vi.fn() } }));
vi.mock('../src/utils/binaryPipeline.js', () => ({ upsertBinary: vi.fn() }));
vi.mock('../src/utils/azureBlobService.js', () => ({ uploadToAzure: vi.fn() }));
vi.mock('fs', async (original) => {
  const fs = { ...(await original()).default, existsSync: () => true, writeFileSync: () => {} };
  return { ...fs, default: fs };
});

import pool from '../src/config/db.js';
import { upsertBinary } from '../src/utils/binaryPipeline.js';
import { uploadToAzure } from '../src/utils/azureBlobService.js';
import { getByEmail, uploadDocument } from '../src/features/official-profiling/profile.js';

const response = () => ({ status: vi.fn().mockReturnThis(), json: vi.fn() });

describe('Application document uploads', () => {
  const client = { query: vi.fn(), release: vi.fn() };
  beforeEach(() => {
    vi.resetAllMocks();
    client.query.mockResolvedValue({ rows: [] });
    pool.connect.mockResolvedValue(client);
    pool.query.mockResolvedValue({ rows: [] });
    upsertBinary.mockResolvedValue({ binary_id: 'file-id' });
    uploadToAzure.mockResolvedValue({ blobUrl: 'https://example.test/file.pdf' });
  });

  it.each(['wes', 'cv', 'ombudsman_clearance', 'sandiganbayan_clearance', 'csc_clearance', 'nbi_clearance', 'deped_clearance'])('links %s to the official', async (docType) => {
    const res = response();
    const file = { buffer: Buffer.from('%PDF'), mimetype: 'application/pdf', originalname: 'file.pdf' };
    await uploadDocument({ params: { TLOid: 'TLO-1', docType }, file }, res);
    expect(client.query).toHaveBeenCalledWith(expect.stringContaining(`SET ${docType}_binary_id = $1`), ['file-id', 'TLO-1']);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true, binary_id: 'file-id' }));
  });
});

describe('Profile lookup by email', () => {
  const lookup = async (rows, tloid) => {
    pool.query.mockReset().mockImplementation(async (sql) => ({ rows: /FROM third_level_official_masterlist/.test(sql) ? rows : [] }));
    const res = response();
    await getByEmail({ query: { email: 'two-records@example.test', tloid } }, res);
    return { sql: pool.query.mock.calls[0][0], body: res.json.mock.calls[0][0] };
  };
  const two = () => [{ TLOid: 'TLO-1', position_title: 'DIRECTOR' }, { TLOid: 'TLO-2', position_title: 'DIRECTOR' }];

  it('lists every record and opens the requested one', async () => {
    const { sql, body } = await lookup(two(), 'TLO-2');
    expect(sql).toContain('ORDER BY "TLOid" ASC');
    expect(body.data.TLOid).toBe('TLO-2');
    expect(body.records.map(r => r.TLOid)).toEqual(['TLO-1', 'TLO-2']);
  });

  it('ignores a record that is not under this email', async () => {
    const { body } = await lookup(two(), 'TLO-999');
    expect(body.data.TLOid).toBe('TLO-1');
  });

  it('offers no choice when there is only one record', async () => {
    const { body } = await lookup(two().slice(0, 1));
    expect(body.data.TLOid).toBe('TLO-1');
    expect(body.records).toEqual([]);
  });
});

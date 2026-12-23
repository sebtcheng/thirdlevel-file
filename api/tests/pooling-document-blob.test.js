import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/config/db.js', () => ({ default: { query: vi.fn(), connect: vi.fn() } }));
vi.mock('../src/utils/binaryPipeline.js', () => ({ upsertBinary: vi.fn() }));
vi.mock('../src/utils/azureBlobService.js', () => ({ uploadToAzure: vi.fn() }));

import pool from '../src/config/db.js';
import { upsertBinary } from '../src/utils/binaryPipeline.js';
import { uploadToAzure } from '../src/utils/azureBlobService.js';
import { storeApplicationDocument } from '../src/features/pooling/repositories/documentRepository.js';

const pdf = Buffer.from('%PDF-1.4 test');
const id = '9c9c0a52-0d6a-4a4f-8b57-69f5d33d7d5f';
const blobUrl = 'https://example.blob.core.windows.net/tlo-main/owner/pds/pds_owner_20261201_120000.pdf';

describe('Application document copy to Azure Blob Storage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    upsertBinary.mockResolvedValue({ binary_id: id, stored_size: 42 });
  });

  it('uploads a new document to Azure and records its blob URL', async () => {
    pool.query.mockResolvedValueOnce({ rows: [{ azure_blob_url: null }] }).mockResolvedValueOnce({ rows: [] });
    uploadToAzure.mockResolvedValue({ blobUrl });

    const stored = await storeApplicationDocument(pdf, 'application/pdf', { originalName: 'PDS.pdf', owner: 'owner', docType: 'pds' });

    expect(stored).toEqual({ binary_id: id, stored_size: 42 });
    expect(uploadToAzure).toHaveBeenCalledWith(pdf, 'PDS.pdf', 'application/pdf', 'owner', 'pds');
    expect(pool.query).toHaveBeenLastCalledWith('UPDATE unified_binaries SET azure_blob_url = $1 WHERE id = $2', [blobUrl, id]);
  });

  it('does not upload again when the deduplicated binary is already in Azure', async () => {
    pool.query.mockResolvedValueOnce({ rows: [{ azure_blob_url: blobUrl }] });
    await storeApplicationDocument(pdf, 'application/pdf', { originalName: 'PDS.pdf', owner: 'owner' });
    expect(uploadToAzure).not.toHaveBeenCalled();
  });

  it('still returns the stored document when Azure is unavailable', async () => {
    pool.query.mockResolvedValueOnce({ rows: [{ azure_blob_url: null }] });
    uploadToAzure.mockRejectedValue(new Error('AZURE_STORAGE_CONNECTION_STRING is not configured'));
    const stored = await storeApplicationDocument(pdf, 'application/pdf');
    expect(stored.binary_id).toBe(id);
    expect(uploadToAzure).toHaveBeenCalledWith(pdf, 'document', 'application/pdf', 'pooling', 'application-document');
    expect(pool.query).toHaveBeenCalledTimes(1);
  });
});

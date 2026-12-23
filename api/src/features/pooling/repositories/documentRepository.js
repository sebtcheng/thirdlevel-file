import pool from '../../../config/db.js';
import { upsertBinary } from '../../../utils/binaryPipeline.js';
import { uploadToAzure } from '../../../utils/azureBlobService.js';

// Stores the document in unified_binaries (unchanged), then copies it to Azure Blob Storage
// like the profiling upload does. The Azure copy is best effort: if it fails, the upload still
// succeeds from the database copy and the failure is logged.
export const storeApplicationDocument = async (buffer, mimeType, file = {}) => {
  const stored = await upsertBinary(pool, buffer, mimeType);
  try {
    const { rows } = await pool.query('SELECT azure_blob_url FROM unified_binaries WHERE id = $1', [stored.binary_id]);
    if (!/^https?:\/\//.test(rows[0]?.azure_blob_url || '')) {
      const folder = (value, fallback) => String(value || fallback).replace(/[^\w-]/g, '_').slice(0, 100);
      const azureData = await uploadToAzure(
        buffer,
        file.originalName || 'document',
        mimeType,
        folder(file.owner, 'pooling'),
        folder(file.docType, 'application-document')
      );
      await pool.query('UPDATE unified_binaries SET azure_blob_url = $1 WHERE id = $2', [azureData.blobUrl, stored.binary_id]);
    }
  } catch (err) {
    console.warn(`[PoolingUpload] Azure upload skipped/failed for ${stored.binary_id}: ${err.message}`);
  }
  return stored;
};

// Replace one legacy browser-only attachment with a server-stored binary reference.
// Ownership is enforced in the same statement; only 'bin-...' entries may be relinked.
export const relinkApplicationDocument = async (candidateId, applicationId, docType, attachment) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(`
      SELECT document_attachments FROM applications
      WHERE id = $1 AND candidate_id = $2 FOR UPDATE
    `, [applicationId, String(candidateId)]);
    if (!rows.length) {
      await client.query('ROLLBACK');
      return { found: false, relinked: false };
    }
    const attachments = Array.isArray(rows[0].document_attachments) ? rows[0].document_attachments : [];
    const index = attachments.findIndex(item => item?.doc_type === docType && String(item?.binary_id || '').startsWith('bin-'));
    if (index === -1) {
      await client.query('ROLLBACK');
      return { found: true, relinked: false };
    }
    const updated = { ...attachments[index], ...attachment };
    attachments[index] = updated;
    await client.query('UPDATE applications SET document_attachments = $1::jsonb, updated_at = NOW() WHERE id = $2', [JSON.stringify(attachments), applicationId]);
    await client.query('COMMIT');
    return { found: true, relinked: true, attachment: updated };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

import { describe, it, expect } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import DocumentsTab from '../src/components/official-profiling/DocumentsTab.jsx';
import LegalTab from '../src/components/official-profiling/LegalTab.jsx';
import {
  APPLICATION_CLEARANCES, APPLICATION_DOCUMENTS, hasApplicationFiles, markPresentPositions
} from '../src/components/official-profiling/applyingDocuments.js';

const render = (Tab, tab, profile) => renderToStaticMarkup(createElement(Tab, {
  tab, profile, isEditing: true, uploadedFileNames: {}, uploadingDocs: {}, setP: () => {}
}));

describe('Applying for a Position', () => {
  it('shows the switch on both tabs and the extra files only when it is on', () => {
    for (const [Tab, tab, documents] of [[DocumentsTab, 'documents', APPLICATION_DOCUMENTS], [LegalTab, 'legal', APPLICATION_CLEARANCES]]) {
      const off = render(Tab, tab, { is_applying_for_position: false });
      const on = render(Tab, tab, { is_applying_for_position: true });
      expect(off).toContain('aria-checked="false"');
      expect(on).toContain('aria-checked="true"');
      for (const { label } of documents) {
        expect(off).not.toContain(`>${label}<`);
        expect(on).toContain(`>${label}<`);
      }
    }
  });

  it('requires every extra file only while applying', () => {
    expect(hasApplicationFiles({ is_applying_for_position: false }, APPLICATION_DOCUMENTS)).toBe(true);
    expect(hasApplicationFiles({ is_applying_for_position: true, wes_binary_id: 'a' }, APPLICATION_DOCUMENTS)).toBe(false);
    expect(hasApplicationFiles({ is_applying_for_position: true, wes_binary_id: 'a', cv_binary_id: 'b' }, APPLICATION_DOCUMENTS)).toBe(true);
  });
});

describe('Present positions', () => {
  it('treats a started position without a To date as present, and keeps recorded end dates', () => {
    const [open, ended, blank] = markPresentPositions([
      { start_date: '2020-01-01', end_date: '', oic_positions: [{ oic_start_date: '2021-01-01', oic_end_date: '' }] },
      { start_date: '2020-01-01', end_date: '2022-01-01', status: 'Active' },
      { start_date: '', end_date: '' }
    ]);
    expect(open.is_current).toBe(true);
    expect(open.oic_positions[0].is_current).toBe(true);
    expect(ended).toMatchObject({ is_current: false, end_date: '2022-01-01' });
    expect(blank.is_current).toBe(false);
  });
});

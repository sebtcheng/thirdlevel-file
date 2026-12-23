import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const controlCenterSource = fs.readFileSync(
  path.resolve('ui/src/pages/ControlCenter.jsx'),
  'utf8'
);

describe('ControlCenter layout & header wiring', () => {
  it('passes Control Center title and subtitle to AdminLayout without duplicating them in main', () => {
    expect(controlCenterSource).toContain('pageTitle="Control Center"');
    expect(controlCenterSource).toContain('pageSubtitle="Manage public access to the Application Portal and application submissions."');
    expect(controlCenterSource).not.toContain('<h1');
  });

  it('renders Application Portal and Submission date range in a full-width two-column grid', () => {
    expect(controlCenterSource).toContain('grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch');
    expect(controlCenterSource).toContain('Application Portal');
    expect(controlCenterSource).toContain('Submission date range');
    expect(controlCenterSource).toContain('Save Submission Dates');
  });
});

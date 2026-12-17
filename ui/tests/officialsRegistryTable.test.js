import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const officialsRegistrySource = fs.readFileSync(
  path.resolve('ui/src/pages/OfficialsRegistry.jsx'),
  'utf8'
);

const contentAreaSource = fs.readFileSync(
  path.resolve('ui/src/components/officials-registry/ContentArea.jsx'),
  'utf8'
);

const statsCardsSource = fs.readFileSync(
  path.resolve('ui/src/components/officials-registry/StatsCards.jsx'),
  'utf8'
);

const applicantSubmissionsSource = fs.readFileSync(
  path.resolve('ui/src/components/officials-registry/ApplicantSubmissionsTable.jsx'),
  'utf8'
);

describe('OfficialsRegistry & ContentArea table layout', () => {
  it('orders the first three columns as Official Profile, Region, Division', () => {
    const nameIdx = officialsRegistrySource.indexOf("label: 'Official Profile'");
    const regionIdx = officialsRegistrySource.indexOf("label: 'Region'");
    const divisionIdx = officialsRegistrySource.indexOf("label: isCentralOfficeView ? 'Strand' : 'Division'");

    expect(nameIdx).toBeGreaterThan(-1);
    expect(regionIdx).toBeGreaterThan(nameIdx);
    expect(divisionIdx).toBeGreaterThan(regionIdx);
  });

  it('pins the first column with sticky left-0 and opaque backgrounds', () => {
    expect(contentAreaSource).toContain("index === 0 ? 'sticky left-0 z-30 border-r border-muted'");
    expect(contentAreaSource).toContain('sticky left-0 z-20 bg-white group-hover:bg-brand-50 border-r border-muted');
  });

  it('uses horizontal scrolling and auto-sized table layout without table-fixed', () => {
    expect(contentAreaSource).toContain('overflow-x-auto');
    expect(contentAreaSource).toContain('table-auto');
    expect(contentAreaSource).not.toContain('table-fixed');
  });

  it('renders Profile Completion as a percentage with a matching progress bar', () => {
    expect(contentAreaSource).toContain('Math.min(100, Math.max(0, Math.round(item.profile_completion)))');
    expect(contentAreaSource).toContain('{pct}%');
    expect(contentAreaSource).toContain('h-2 bg-brand-50 rounded-full overflow-hidden');
    expect(contentAreaSource).toContain('style={{ width: `${pct}%` }}');
  });

  it('enables multi-line cell wrapping and constrains header select widths', () => {
    expect(contentAreaSource).toContain('whitespace-normal break-words leading-snug');
    expect(contentAreaSource).toContain('w-full min-w-0 max-w-full truncate');
  });

  it('removes ApprovalTabs from OfficialsRegistry and renders 4 Pending Approvals KPI cards', () => {
    expect(officialsRegistrySource).not.toContain('<ApprovalTabs');
    expect(statsCardsSource).toContain('Pending Approvals');
    expect(statsCardsSource).toContain('Complete Profiles');
    expect(statsCardsSource).toContain('Incomplete / Unassigned');
    expect(statsCardsSource).toContain('Rejected');
  });

  it('replaces TIMON Applications banner card with 4 KPI cards and slide-over filter drawer', () => {
    expect(applicantSubmissionsSource).not.toContain('TIMON Applications Submissions');
    expect(applicantSubmissionsSource).not.toContain('Records Management • Applications');
    expect(applicantSubmissionsSource).toContain('Total Submissions');
    expect(applicantSubmissionsSource).toContain('Qualified');
    expect(applicantSubmissionsSource).toContain('Unassessed');
    expect(applicantSubmissionsSource).toContain('Not Qualified');
    expect(applicantSubmissionsSource).toContain('isFilterOpen');
  });

  it('boldfaces first-column person and candidate names in tables', () => {
    expect(contentAreaSource).toContain('person-title font-bold');
    expect(applicantSubmissionsSource).toContain('person-title font-bold');
  });
});

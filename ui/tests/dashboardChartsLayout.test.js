import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const homeSource = fs.readFileSync(path.resolve('ui/src/pages/Home.jsx'), 'utf8');
const donutSource = fs.readFileSync(path.resolve('ui/src/components/home/StaffingDonutCard.jsx'), 'utf8');
const analyticsSource = fs.readFileSync(path.resolve('ui/src/pages/MainDashboard/components/AnalyticsSection.jsx'), 'utf8');
const drilldownSource = fs.readFileSync(path.resolve('ui/src/pages/MainDashboard/components/DrilldownChart.jsx'), 'utf8');

describe('Executive Dashboard asymmetric chart row layout', () => {
  it('places AnalyticsSection on the left (~62%) and StaffingDonutCard on the right (~38%)', () => {
    expect(homeSource).toContain('grid grid-cols-1 lg:grid-cols-[1.65fr_1fr] gap-6 items-stretch');
    const gridIdx = homeSource.indexOf('grid grid-cols-1 lg:grid-cols-[1.65fr_1fr] gap-6 items-stretch');
    const analyticsIdx = homeSource.indexOf('<AnalyticsSection', gridIdx);
    const donutIdx = homeSource.indexOf('<StaffingDonutCard', gridIdx);
    expect(analyticsIdx).toBeGreaterThan(gridIdx);
    expect(donutIdx).toBeGreaterThan(analyticsIdx);
  });

  it('preserves Regular, OIC, and Vacant breakdown rows and Total positions label in StaffingDonutCard', () => {
    expect(donutSource).toContain('dash-card h-full flex flex-col');
    expect(donutSource).toContain('Total positions');
    expect(donutSource).toContain("name: 'Regular'");
    expect(donutSource).toContain("name: 'OIC'");
    expect(donutSource).toContain("name: 'Vacant'");
  });

  it('preserves Heat Map toggle, National Overview, segmented bars, and row drilldown', () => {
    expect(analyticsSource).toContain('mdb-card h-full flex flex-col');
    expect(analyticsSource).toContain('Heat Map');
    expect(analyticsSource).toContain('National Overview');
    expect(drilldownSource).toContain('onRowDrill');
    expect(drilldownSource).toContain('rounded-full');
  });
});

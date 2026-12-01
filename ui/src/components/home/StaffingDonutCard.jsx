import { MantineProvider } from '@mantine/core';
import { DonutChart } from '@mantine/charts';

// Same three groups and colors as the drilldown bar graph.
const SLICES = [
  { key: 'regular', name: 'Regular', note: 'Filled by a regular official', color: 'var(--color-success-700)' },
  { key: 'oic', name: 'OIC', note: 'Held by an officer-in-charge', color: 'var(--color-gold)' },
  { key: 'vacant', name: 'Vacant', note: 'Unfilled position', color: 'var(--color-danger-700)' }
];

// Donut of all third level positions: Regular vs OIC vs Vacant (unfilled).
const StaffingDonutCard = ({ counts, loading }) => {
  const total = SLICES.reduce((sum, s) => sum + (counts[s.key] || 0), 0);
  const data = SLICES.map((s) => ({ name: s.name, value: counts[s.key] || 0, color: s.color }));
  const pct = (value) => (total ? Math.round((value / total) * 100) : 0);

  return (
    <section className="dash-card">
      <div className="dash-head">
        <h3>Third Level Positions</h3>
        <p>Regular officials vs officers-in-charge vs unfilled positions, nationwide.</p>
      </div>

      {loading ? (
        <div className="p-8 text-center text-slate-400 font-bold text-sm">Loading chart...</div>
      ) : total === 0 ? (
        <div className="p-8 text-center text-slate-400 font-bold text-sm">No records</div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-10 px-5 py-5">
          <MantineProvider withGlobalClasses={false}>
            <DonutChart
              data={data}
              size={200}
              thickness={28}
              paddingAngle={2}
              tooltipDataSource="segment"
              chartLabel={`${total.toLocaleString()} total`}
              aria-label={`Third level positions: ${data.map((d) => `${d.name} ${d.value}`).join(', ')}`}
            />
          </MantineProvider>

          <ul className="w-full sm:flex-1 grid gap-3 sm:grid-cols-3">
            {SLICES.map((s, i) => (
              <li key={s.key} className="rounded-card border border-muted px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: s.color }} aria-hidden="true" />
                  <span className="text-[15px] font-semibold text-heading">{s.name}</span>
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-data text-[28px] font-bold leading-none text-heading">{data[i].value.toLocaleString()}</span>
                  <span className="text-[13px] font-semibold text-secondary">{pct(data[i].value)}%</span>
                </div>
                <p className="mt-1 text-[13px] text-secondary">{s.note}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};

export default StaffingDonutCard;

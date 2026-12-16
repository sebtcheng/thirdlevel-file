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
    <section className="dash-card h-full flex flex-col">
      <div className="dash-head">
        <h3>Third Level Positions</h3>
        <p>Regular officials vs officers-in-charge vs unfilled positions, nationwide.</p>
      </div>

      {loading ? (
        <div className="p-8 text-center text-slate-400 font-bold text-sm flex-1 flex items-center justify-center">Loading chart...</div>
      ) : total === 0 ? (
        <div className="p-8 text-center text-slate-400 font-bold text-sm flex-1 flex items-center justify-center">No records</div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-between gap-6 px-5 py-5">
          <div className="relative flex items-center justify-center my-auto">
            <MantineProvider withGlobalClasses={false}>
              <DonutChart
                data={data}
                size={190}
                thickness={24}
                paddingAngle={3}
                tooltipDataSource="segment"
                aria-label={`Third level positions: ${data.map((d) => `${d.name} ${d.value}`).join(', ')}`}
              />
            </MantineProvider>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-ui font-extrabold tabular-nums text-[28px] leading-none text-[#0B2A4A]">
                {total.toLocaleString()}
              </span>
              <span className="font-body text-[12px] text-[#566176] mt-1">
                Total positions
              </span>
            </div>
          </div>

          <ul className="w-full divide-y divide-[#E5E8F2] border-t border-[#E5E8F2]">
            {SLICES.map((s, i) => (
              <li key={s.key} className="flex items-center justify-between gap-3 py-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: s.color }} aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="font-ui font-bold text-[14px] leading-tight text-[#0B2A4A]">{s.name}</div>
                    <p className="font-body text-[12px] leading-snug text-[#566176] mt-0.5">{s.note}</p>
                  </div>
                </div>
                <div className="flex items-baseline gap-2.5 shrink-0">
                  <span className="font-ui font-bold tabular-nums text-[15px] leading-none text-[#0B2A4A]">
                    {data[i].value.toLocaleString()}
                  </span>
                  <span className="w-9 text-right font-body tabular-nums text-[12.5px] text-[#566176]">
                    {pct(data[i].value)}%
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};

export default StaffingDonutCard;

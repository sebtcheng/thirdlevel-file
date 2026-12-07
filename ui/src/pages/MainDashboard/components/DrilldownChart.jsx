import React from 'react';

const SEGMENT_DEFS = [
  { key: 'regular', label: 'Regular', color: 'var(--color-success-700)' },
  { key: 'oic', label: 'OIC', color: 'var(--color-gold)' },
  { key: 'vacant', label: 'Vacant', color: 'var(--color-danger-700)' }
];

const DrilldownChart = ({
  groupKey,
  groups,
  maxTotal,
  viewType,
  onRowDrill
}) => {
  const groupNames = Object.keys(groups).sort();

  if (groupNames.length === 0) {
    return (
      <p style={{ textAlign: 'center', padding: '30px', color: 'var(--mdb-muted)', fontSize: '13px', fontWeight: 600 }}>
        No matching records found for current filter selection.
      </p>
    );
  }

  if (viewType === 'stacked') {
    // Largest groups first; ties keep alphabetical order.
    const data = groupNames
      .map((gName) => ({ name: gName, ...groups[gName] }))
      .sort((a, b) => b.total - a.total);
    const scaleMax = Math.max(maxTotal || 0, data[0]?.total || 1, 1);

    return (
      <div className="flex flex-col gap-0.5" role="list" aria-label={`Geographic drilldown by ${groupKey}`}>
        {data.map((row) => (
          <button
            key={row.name}
            type="button"
            onClick={() => onRowDrill(row.name)}
            title={`${row.name}: ${row.regular} Regular, ${row.oic} OIC, ${row.vacant} Vacant (${row.total} total) — Click to drill down`}
            className="group flex items-center gap-2.5 rounded px-1 py-[2px] text-left transition-colors hover:bg-[#EEF2F7]/70"
          >
            <span className="w-[112px] shrink-0 truncate text-right font-body text-[12px] leading-tight text-[#566176] group-hover:text-[#0B2A4A]">
              {row.name}
            </span>
            <div className="flex flex-1 min-w-0 items-center gap-[3px]">
              {SEGMENT_DEFS.map((seg) => {
                const val = row[seg.key] || 0;
                if (val <= 0) return null;
                const widthPct = Math.max((val / scaleMax) * 86, 0);
                return (
                  <span
                    key={seg.key}
                    className="h-[7px] rounded-full shrink-0 transition-opacity group-hover:opacity-90"
                    style={{
                      width: `${widthPct}%`,
                      minWidth: '6px',
                      backgroundColor: seg.color
                    }}
                  />
                );
              })}
              <span className="ml-1.5 shrink-0 font-ui font-bold tabular-nums text-[12px] leading-tight text-[#0B2A4A]">
                {row.total}
              </span>
            </div>
          </button>
        ))}
      </div>
    );
  }

  return (
    <div style={{ overflowX: 'auto', borderRadius: 'var(--radius-md)', border: '1.5px solid var(--mdb-line)' }}>
      <table className="mdb-heatmap-table">
        <thead>
          <tr>
            <th>Group ({groupKey})</th>
            <th>Regular</th>
            <th>OIC</th>
            <th>Vacant</th>
            <th>Total Count</th>
          </tr>
        </thead>
        <tbody>
          {groupNames.map((gName) => {
            const g = groups[gName];
            return (
              <tr
                key={gName}
                onClick={() => onRowDrill(gName)}
                style={{ cursor: 'pointer' }}
                title={`Click to drill down into ${gName}`}
              >
                <td style={{ fontWeight: 700, textAlign: 'left', color: 'var(--mdb-navy)' }}>{gName}</td>
                <td style={{ background: `rgb(var(--rgb-success-700)/${Math.min(g.regular / maxTotal + 0.1, 0.85)})`, color: 'white' }}>
                  {g.regular}
                </td>
                <td style={{ background: `rgb(var(--rgb-gold)/${Math.min(g.oic / maxTotal + 0.1, 0.85)})`, color: 'var(--mdb-navy)' }}>
                  {g.oic}
                </td>
                <td style={{ background: `rgb(var(--rgb-danger-700)/${Math.min(g.vacant / maxTotal + 0.1, 0.85)})`, color: 'white' }}>
                  {g.vacant}
                </td>
                <td style={{ fontWeight: 800, color: 'var(--mdb-navy)' }}>{g.total}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default React.memo(DrilldownChart);

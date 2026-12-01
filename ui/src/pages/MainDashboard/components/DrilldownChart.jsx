import React from 'react';
import { MantineProvider } from '@mantine/core';
import { BarChart } from '@mantine/charts';

// Same three groups and colors as the heat map below and the staffing donut.
const STAFFING_SERIES = [
  { name: 'regular', label: 'Regular', color: 'var(--color-success-700)' },
  { name: 'oic', label: 'OIC', color: 'var(--color-gold)' },
  { name: 'vacant', label: 'Vacant', color: 'var(--color-danger-700)' }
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

    return (
      <MantineProvider withGlobalClasses={false}>
        <BarChart
          h={Math.max(data.length * 40 + 60, 180)}
          data={data}
          dataKey="name"
          type="stacked"
          orientation="vertical"
          series={STAFFING_SERIES}
          withLegend
          legendProps={{ verticalAlign: 'top', height: 44 }}
          gridAxis="y"
          strokeDasharray="0"
          gridColor="var(--color-muted)"
          textColor="var(--color-secondary)"
          maxBarWidth={24}
          yAxisProps={{ width: 170, interval: 0 }}
          barProps={(series) => ({
            stroke: 'var(--color-white)',
            strokeWidth: 1,
            // The last segment of each bar carries the row total at the bar's end.
            ...(series.name === 'vacant' && {
              label: ({ x, y, width, height, index }) => (
                <text
                  x={x + width + 8}
                  y={y + height / 2}
                  dominantBaseline="central"
                  fill="var(--color-heading)"
                  fontSize={13}
                  fontWeight={700}
                >
                  {data[index]?.total}
                </text>
              )
            })
          })}
          barChartProps={{
            margin: { top: 0, right: 48, bottom: 0, left: 0 },
            onClick: (state) => { if (state?.activeLabel) onRowDrill(state.activeLabel); },
            style: { cursor: 'pointer' }
          }}
        />
      </MantineProvider>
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

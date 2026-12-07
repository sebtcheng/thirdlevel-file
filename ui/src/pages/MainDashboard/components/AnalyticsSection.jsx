import React from 'react';
import DrilldownChart from './DrilldownChart';

const AnalyticsSection = ({
  drillLevel,
  drillPath,
  drilldownViewType,
  groups,
  maxTotal,
  groupKey,
  onToggleView,
  onSetDrillLevel,
  onRowDrill
}) => {
  return (
    <section className="mdb-card h-full flex flex-col">
      <div className="mdb-card-inner flex-1 flex flex-col">
        <div className="mdb-card-header">
          <div>
            <h2 className="font-ui font-bold text-[#0B2A4A]">Geographic &amp; Organizational Drilldown</h2>
            <p className="mdb-card-subtitle font-body italic text-[#566176]">
              Click a row to drill down: Region → Division → Municipality / City.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button
              type="button"
              className="mdb-chart-toggle font-ui"
              onClick={onToggleView}
            >
              {drilldownViewType === 'stacked' ? 'Heat Map' : 'Stacked Bar'}
            </button>
          </div>
        </div>

        {/* Sub-header: Breadcrumb Navigation + Compact Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E8F2] pb-2.5 mb-3">
          <div className="mdb-breadcrumb !mb-0 !pb-0 !border-b-0">
            <span className="underline underline-offset-2" onClick={() => onSetDrillLevel(0, null)}>National Overview</span>
            {drillLevel >= 1 && drillPath[0] && (
              <>
                &nbsp;➔&nbsp;
                <span className="underline underline-offset-2" onClick={() => onSetDrillLevel(1, drillPath[0])}>{drillPath[0]}</span>
              </>
            )}
            {drillLevel >= 2 && drillPath[1] && (
              <>
                &nbsp;➔&nbsp;
                <span className="underline underline-offset-2" onClick={() => onSetDrillLevel(2, drillPath[1])}>{drillPath[1]}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-3.5 text-[12px] font-body text-[#566176]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[3px] bg-[#17603F]" aria-hidden="true" />
              Regular
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[3px] bg-[#E0A800]" aria-hidden="true" />
              OIC
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[3px] bg-[#B42318]" aria-hidden="true" />
              Vacant
            </span>
          </div>
        </div>

        {/* Analytics Drilldown Container */}
        <DrilldownChart
          groupKey={groupKey}
          groups={groups}
          maxTotal={maxTotal}
          viewType={drilldownViewType}
          onRowDrill={onRowDrill}
        />
      </div>
    </section>
  );
};

export default React.memo(AnalyticsSection);

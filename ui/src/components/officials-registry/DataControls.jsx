import { useEffect } from 'react';
import { MagnifyingGlass as FiSearch, ArrowsClockwise as FiRefreshCw, SquaresFour as FiGrid, List as FiList, Stack as FiLayers, X as FiX } from '@phosphor-icons/react';
import { expandAcronym } from '../../utils/officialsUtils';

const selectClass =
  'h-9 w-full rounded-lg border border-muted bg-white px-3 text-[13px] font-body font-medium text-heading focus:outline-none focus:border-brand-700';

const labelClass = 'block font-ui text-[12px] font-bold uppercase tracking-wider text-[#0B2A4A] mb-1.5';

const DataControls = ({ isOpen = false, onClose, dependentOffices, designationFilter, designations, levelFilter, officeFilter, positionFilter, regionFilter, searchTerm, setActiveTab, setDesignationFilter, setLevelFilter, setOfficeFilter, setOicOnly, setPositionFilter, setRegionFilter, setSearchTerm, setStrandFilter, setTableFilters, setViewMode, strandFilter, strands, tabPositions, viewMode }) => {
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleReset = () => {
    setSearchTerm('');
    setTableFilters({});
    setActiveTab('All');
    setLevelFilter('All');
    setRegionFilter('All');
    setStrandFilter('All');
    setOfficeFilter('All');
    setPositionFilter('All');
    setDesignationFilter('All');
    setOicOnly(false);
  };

  return (
    <div className="fixed inset-0 z-[130] flex justify-end" role="dialog" aria-modal="true" aria-label="Filter officials">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over drawer */}
      <aside className="relative z-10 flex h-full w-full max-w-[380px] flex-col border-l border-muted bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-muted px-5 py-4">
          <div>
            <h2 className="font-ui text-[16px] font-bold text-[#0B2A4A]">Filters</h2>
            <p className="font-body text-[12px] italic text-[#566176]">Refine personnel records &amp; view mode</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-muted text-secondary hover:bg-brand-50 hover:text-heading transition-colors"
          >
            <FiX size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
          {/* Search Input */}
          <div>
            <label className={labelClass} htmlFor="registry-filter-search">Search</label>
            <div className="relative">
              <FiSearch size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary pointer-events-none" />
              <input
                id="registry-filter-search"
                type="text"
                aria-label="Search officials"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search name, position, or office..."
                className="h-9 w-full rounded-lg border border-muted bg-white pl-9 pr-3 text-[13px] font-body text-heading placeholder:font-body placeholder:italic placeholder:text-secondary focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>

          {/* Level Dropdown */}
          <div>
            <label className={labelClass} htmlFor="registry-filter-level">Office Level</label>
            <select id="registry-filter-level" aria-label="Level" className={selectClass} value={levelFilter} onChange={(e) => setLevelFilter(e.target.value)} title={levelFilter}>
              <option value="All">All CO / RO / SDO</option>
              <option value="Central Office">Central Office</option>
              <option value="Regional Office">Regional Office</option>
              <option value="Schools Division Office">Schools Division Office</option>
            </select>
          </div>

          {/* Region Dropdown */}
          <div>
            <label className={labelClass} htmlFor="registry-filter-region">Region</label>
            <select id="registry-filter-region" aria-label="Region" className={selectClass} value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)} title={regionFilter}>
              <option value="All">All Regions</option>
              <option value="Central Office">Central Office</option>
              <option value="Region I">Region I</option>
              <option value="Region II">Region II</option>
              <option value="Region III">Region III</option>
              <option value="Region IV-A">Region IV-A</option>
              <option value="Region IV-B">Region IV-B</option>
              <option value="Region V">Region V</option>
              <option value="Region VI">Region VI</option>
              <option value="Region VII">Region VII</option>
              <option value="Region VIII">Region VIII</option>
              <option value="Region IX">Region IX</option>
              <option value="Region X">Region X</option>
              <option value="Region XI">Region XI</option>
              <option value="Region XII">Region XII</option>
              <option value="CARAGA">CARAGA</option>
              <option value="NCR">NCR</option>
              <option value="CAR">CAR</option>
              <option value="NIR">NIR</option>
              <option value="BARMM">BARMM</option>
            </select>
          </div>

          {/* Strand / Division Dropdown */}
          {levelFilter === 'Central Office' || regionFilter === 'Central Office' ? (
            <div>
              <label className={labelClass} htmlFor="registry-filter-strand">Strand</label>
              <select id="registry-filter-strand" aria-label="Strand" className={selectClass} value={strandFilter} onChange={(e) => setStrandFilter(e.target.value)} title={strandFilter === 'All' ? 'All Strands' : strandFilter}>
                <option value="All">All Strands</option>
                {strands.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className={labelClass} htmlFor="registry-filter-division">Division</label>
              <select id="registry-filter-division" aria-label="Division" className={selectClass} value={officeFilter} onChange={(e) => setOfficeFilter(e.target.value)} title={officeFilter === 'All' ? 'All Divisions' : officeFilter}>
                <option value="All">All Divisions</option>
                {dependentOffices.map(o => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </div>
          )}

          {/* Designation Dropdown */}
          <div>
            <label className={labelClass} htmlFor="registry-filter-designation">Designation</label>
            <select id="registry-filter-designation" aria-label="Designation" className={selectClass} value={designationFilter} onChange={(e) => setDesignationFilter(e.target.value)} title={designationFilter === 'All' ? 'All Designations' : expandAcronym(designationFilter)}>
              <option value="All">All Designations</option>
              {designations.map(d => (
                <option key={d} value={d}>{expandAcronym(d)}</option>
              ))}
            </select>
          </div>

          {/* Position Dropdown */}
          <div>
            <label className={labelClass} htmlFor="registry-filter-position">Position</label>
            <select id="registry-filter-position" aria-label="Position" className={selectClass} value={positionFilter} onChange={(e) => setPositionFilter(e.target.value)} title={positionFilter}>
              <option value="All">All Positions</option>
              {tabPositions.map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

          {/* View Toggles */}
          <div>
            <span className={labelClass}>View Mode</span>
            <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-muted bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`h-8 rounded-md flex items-center justify-center gap-1.5 font-ui text-[12px] font-semibold transition-colors ${viewMode === 'table' ? 'bg-[#0B2A4A] text-white' : 'text-secondary hover:text-heading hover:bg-white'}`}
                title="Table view"
              >
                <FiList size={14} /> Table
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`h-8 rounded-md flex items-center justify-center gap-1.5 font-ui text-[12px] font-semibold transition-colors ${viewMode === 'grid' ? 'bg-[#0B2A4A] text-white' : 'text-secondary hover:text-heading hover:bg-white'}`}
                title="Grid view"
              >
                <FiGrid size={14} /> Grid
              </button>
              <button
                type="button"
                onClick={() => setViewMode('directory')}
                className={`h-8 rounded-md flex items-center justify-center gap-1.5 font-ui text-[12px] font-semibold transition-colors ${viewMode === 'directory' ? 'bg-[#0B2A4A] text-white' : 'text-secondary hover:text-heading hover:bg-white'}`}
                title="Organizational Directory"
              >
                <FiLayers size={14} /> Org
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-muted px-5 py-4">
          <button
            type="button"
            onClick={handleReset}
            className="h-9 px-4 bg-white text-[#B42318] rounded-lg border border-[#B42318] font-ui font-bold text-[12px] tracking-wider uppercase hover:bg-danger-50 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
            title="Reset all filters"
          >
            <FiRefreshCw size={13} />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-5 rounded-lg bg-[#0B2A4A] font-ui text-[12.5px] font-bold uppercase tracking-wider text-white hover:opacity-95 transition-opacity"
          >
            Done
          </button>
        </div>
      </aside>
    </div>
  );
};

export default DataControls;

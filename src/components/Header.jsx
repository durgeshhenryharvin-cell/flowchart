const STATUS = {
  loading: { text: 'Loading…', cls: 'load' },
  saving: { text: 'Saving…', cls: 'save' },
  saved: { text: '✓ Saved to MongoDB', cls: 'ok' },
  offline: { text: '⚠ Offline (local only)', cls: 'off' },
}

export default function Header({
  view, onView, editMode, onToggleEdit, status,
  query, onQuery, onExpandAll, onCollapseAll, onPrint, onReset,
}) {
  const st = STATUS[status] || STATUS.saved
  return (
    <header>
      <div className="bar">
        <div className="brand">
          <div className="logo">HH</div>
          <div>
            <h1>Henry Harvin</h1>
            <p>Organizational Hierarchy &middot; FY 2026</p>
          </div>
        </div>

        <div className="segmented" role="tablist">
          <button className={'seg' + (view === 'grid' ? ' active' : '')} onClick={() => onView('grid')}>▦ Grid</button>
          <button className={'seg' + (view === 'flow' ? ' active' : '')} onClick={() => onView('flow')}>⧉ Flow Chart</button>
        </div>

        <span className={'status ' + st.cls}>{st.text}</span>

        <div className="controls">
          <div className="search">
            <span>🔍</span>
            <input
              type="text"
              placeholder="Search name, role or department..."
              value={query}
              onChange={(e) => onQuery(e.target.value)}
            />
          </div>
          <button className={'btn' + (editMode ? ' editing' : '')} onClick={onToggleEdit}>
            {editMode ? '✓ Done editing' : '✎ Edit'}
          </button>
          {editMode && <button className="btn danger" onClick={onReset}>↺ Reset</button>}
          <button className="btn" onClick={onExpandAll}>⊕ Expand all</button>
          <button className="btn" onClick={onCollapseAll}>⊖ Collapse all</button>
          <button className="btn primary" onClick={onPrint}>⤓ Export PDF</button>
        </div>
      </div>
    </header>
  )
}

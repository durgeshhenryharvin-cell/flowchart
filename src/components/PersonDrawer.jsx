import { initials } from '../data.js'

function resolveColor(p) {
  if (p.color === 'var(--ceo)') return '#f5b301'
  if (p.color === 'var(--cfo)') return '#ff6b6b'
  return p.color
}

function Pill({ p, onOpen }) {
  const c = resolveColor(p)
  return (
    <div className="report-pill" onClick={() => onOpen(p.id)}>
      <div className="mini" style={{ background: c }}>{initials(p.name)}</div>
      <div>
        <div style={{ fontWeight: 700 }}>{p.name}</div>
        <div style={{ color: 'var(--muted)', fontSize: 11 }}>{p.role}</div>
      </div>
    </div>
  )
}

function EditRow({ label, value, onChange }) {
  return (
    <div className="kv edit">
      <span>{label}</span>
      <input value={value || ''} onChange={(e) => onChange(e.target.value)} />
    </div>
  )
}

export default function PersonDrawer({ person, org, onOpen, onClose, editMode, onPatch, onRemoveMember }) {
  if (!person) return <div className="drawer-back" onClick={onClose} />

  const { ceo, cfo, departments, byId } = org
  const c = resolveColor(person)
  const set = (patch) => onPatch(person.id, patch)

  let reportsTo, directs = [], directsLabel = 'Direct reports (0)'
  if (person.kind === 'CEO' || person.kind === 'CFO') {
    reportsTo = <div className="report-pill">— Board of Directors —</div>
    directs = departments.map((d) => d.manager)
    directsLabel = `Department Managers (${directs.length})`
  } else if (person.kind === 'MANAGER') {
    reportsTo = <><Pill p={ceo} onOpen={onOpen} /><Pill p={cfo} onOpen={onOpen} /></>
    directs = (person.teamIds || []).map((i) => byId[i]).filter(Boolean)
    directsLabel = `Team Members (${directs.length})`
  } else {
    reportsTo = byId[person.managerId] ? <Pill p={byId[person.managerId]} onOpen={onOpen} /> : <div className="report-pill">—</div>
  }

  return (
    <>
      <div className="drawer-back open" onClick={onClose} />
      <aside className="drawer open">
        <div className="close" onClick={onClose}>✕</div>
        <div>
          <div className="big-avatar" style={{ background: c }}>{initials(person.name)}</div>
          <h2>{person.name}</h2>
          <div className="sub">{person.role}</div>
          <div style={{ textAlign: 'center', marginTop: 12 }}>
            <span className="mgr-tag" style={{ background: c, color: '#0b1020', fontSize: 11, padding: '4px 12px', borderRadius: 20, fontWeight: 800 }}>{person.dept}</span>
          </div>

          {editMode ? (
            <>
              <div className="stitle">Edit details</div>
              <EditRow label="Name" value={person.name} onChange={(v) => set({ name: v })} />
              <EditRow label="Role" value={person.role} onChange={(v) => set({ role: v })} />
              <EditRow label="Email" value={person.email} onChange={(v) => set({ email: v })} />
              <EditRow label="Location" value={person.location} onChange={(v) => set({ location: v })} />
              <EditRow label="Since" value={person.since} onChange={(v) => set({ since: v })} />
              {person.kind === 'TEAM' && onRemoveMember && (
                <button className="btn danger wide" onClick={() => onRemoveMember(person.id)}>🗑 Remove this employee</button>
              )}
            </>
          ) : (
            <>
              <div className="stitle">Details</div>
              <div className="kv"><span>Level</span><span style={{ color: c }}>{person.kind}</span></div>
              <div className="kv"><span>Email</span><span>{person.email}</span></div>
              <div className="kv"><span>Location</span><span>{person.location}</span></div>
              <div className="kv"><span>With company since</span><span>{person.since}</span></div>
            </>
          )}

          <div className="stitle">Reports to</div>
          {reportsTo}
          <div className="stitle">{directsLabel}</div>
          {directs.length ? directs.map((d) => <Pill key={d.id} p={d} onOpen={onOpen} />) : <div className="report-pill">No direct reports</div>}
        </div>
      </aside>
    </>
  )
}

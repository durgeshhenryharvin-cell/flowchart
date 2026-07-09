import { initials } from '../data.js'

function LeadCard({ p, onOpen, dim, match, editMode, onPatch }) {
  return (
    <div
      className={'lead-card' + (dim ? ' dim' : '') + (match ? ' match-hl' : '')}
      onClick={editMode ? undefined : () => onOpen(p.id)}
    >
      <div className="rankbar" style={{ background: p.color }} />
      <div className="avatar" style={{ background: p.color }}>{initials(p.name)}</div>
      {editMode ? (
        <input
          className="edit-inp center"
          value={p.name}
          onChange={(e) => onPatch(p.id, { name: e.target.value })}
          onClick={(e) => e.stopPropagation()}
          placeholder="Name"
        />
      ) : (
        <div className="name">{p.name}</div>
      )}
      <div className="role">{p.role}</div>
      <span className="tag" style={{ background: p.color, color: '#0b1020' }}>{p.kind}</span>
    </div>
  )
}

export default function Leadership({ ceo, cfo, onOpen, matchOf, editMode, onPatch }) {
  return (
    <>
      <div className="section-head"><h2>Executive Leadership</h2><div className="rule" /></div>
      <div className="leadership">
        <LeadCard p={ceo} onOpen={onOpen} dim={matchOf(ceo) === false} match={matchOf(ceo) === true} editMode={editMode} onPatch={onPatch} />
        <div className="equal-link"><span className="eq">EQUAL</span></div>
        <LeadCard p={cfo} onOpen={onOpen} dim={matchOf(cfo) === false} match={matchOf(cfo) === true} editMode={editMode} onPatch={onPatch} />
      </div>
      <div className="bus" />
    </>
  )
}

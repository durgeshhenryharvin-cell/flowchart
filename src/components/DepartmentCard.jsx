import { initials } from '../data.js'

export default function DepartmentCard({
  dept, collapsed, onToggle, onOpen, matchOf, deptDim,
  editMode, onRenameDept, onRemoveDept, onSetEmoji, onPatchPerson, onAddMember, onRemoveMember,
}) {
  const { did, name, emoji, color, manager, team } = dept
  const total = team.length + 1

  const stop = (e) => e.stopPropagation()

  return (
    <div className={'dept' + (collapsed ? ' collapsed' : '') + (deptDim ? ' dim' : '') + (editMode ? ' editing' : '')}>
      <div className="dept-head" role="button" onClick={editMode ? undefined : onToggle}>
        {editMode ? (
          <input
            className="edit-emoji"
            value={emoji}
            onChange={(e) => onSetEmoji(e.target.value)}
            onClick={stop}
            title="Department icon"
          />
        ) : (
          <div className="d-ico" style={{ background: color + '33' }}>{emoji}</div>
        )}

        <div style={{ flex: 1, minWidth: 0 }}>
          {editMode ? (
            <input
              className="edit-inp d-name-inp"
              value={name}
              onChange={(e) => onRenameDept(e.target.value)}
              onClick={stop}
              placeholder="Department name"
            />
          ) : (
            <div className="d-name">{name}</div>
          )}
          <div className="d-sub">{team.length} team members</div>
        </div>

        {editMode ? (
          <button className="icon-btn del" onClick={(e) => { stop(e); if (window.confirm(`Remove the "${name}" department and its ${team.length} members?`)) onRemoveDept() }} title="Remove department">🗑</button>
        ) : (
          <>
            <div className="d-count" style={{ background: color }}>{total}</div>
            <div className="chev">▼</div>
          </>
        )}
      </div>

      <div className="dept-body">
        {/* Manager */}
        <div
          className={'mgr person' + (matchOf(manager) === false ? ' dim' : '') + (matchOf(manager) === true ? ' match-hl' : '')}
          onClick={editMode ? undefined : (e) => { stop(e); onOpen(manager.id) }}
        >
          <div className="rankbar" style={{ background: color }} />
          <div className="avatar" style={{ background: color }}>{initials(manager.name)}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            {editMode ? (
              <input className="edit-inp" value={manager.name} onChange={(e) => onPatchPerson(manager.id, { name: e.target.value })} onClick={stop} placeholder="Manager name" />
            ) : (
              <>
                <div className="name">{manager.name}</div>
                <div className="role">{manager.role}</div>
              </>
            )}
          </div>
          <span className="mgr-tag" style={{ background: color }}>Manager</span>
        </div>

        {/* Team */}
        <div className="team">
          {team.map((m) => (
            <div
              key={m.id}
              className={'member person' + (matchOf(m) === false ? ' dim' : '') + (matchOf(m) === true ? ' match-hl' : '')}
              onClick={editMode ? undefined : (e) => { stop(e); onOpen(m.id) }}
            >
              <div className="mini" style={{ background: color }}>{initials(m.name)}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                {editMode ? (
                  <input className="edit-inp sm" value={m.name} onChange={(e) => onPatchPerson(m.id, { name: e.target.value })} onClick={stop} placeholder="Employee name" />
                ) : (
                  <>
                    <div className="name">{m.name}</div>
                    <div className="role">{m.role}</div>
                  </>
                )}
              </div>
              {editMode && (
                <button className="icon-btn del sm" onClick={(e) => { stop(e); onRemoveMember(m.id) }} title="Remove employee">✕</button>
              )}
            </div>
          ))}

          {editMode && (
            <button className="add-member" onClick={onAddMember}>＋ Add employee</button>
          )}
        </div>
      </div>
    </div>
  )
}

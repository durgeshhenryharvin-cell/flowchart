import { useMemo, useState, useCallback, useEffect, useRef } from 'react'
import { buildOrg, computeDerived, maxId, nextDeptId, emojiForNewDept, deptColor, emailFor } from './data.js'
import { loadOrg, saveOrg, loadLocal, saveLocal } from './api.js'
import Header from './components/Header.jsx'
import Stats from './components/Stats.jsx'
import Leadership from './components/Leadership.jsx'
import DepartmentCard from './components/DepartmentCard.jsx'
import FlowChart from './components/FlowChart.jsx'
import PersonDrawer from './components/PersonDrawer.jsx'

const ZOOM_MIN = 0.4
const ZOOM_MAX = 1.6
const ZOOM_STEP = 0.15

export default function App() {
  const [core, setCore] = useState(null) // { ceo, cfo, departments }
  const [loaded, setLoaded] = useState(false)
  const [status, setStatus] = useState('loading') // loading | saved | saving | offline

  const [view, setView] = useState('grid')
  const [editMode, setEditMode] = useState(false)
  const [query, setQuery] = useState('')
  const [collapsed, setCollapsed] = useState(() => new Set())
  const [selectedId, setSelectedId] = useState(null)
  const [zoom, setZoom] = useState(1)

  const skipSave = useRef(true)

  // ---- Load from MongoDB (fallback to localStorage, then fresh build) ----
  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const remote = await loadOrg()
        if (!alive) return
        if (remote) {
          setCore(remote); setStatus('saved')
        } else {
          const fresh = buildOrg()
          setCore(fresh)
          saveOrg(fresh).then(() => alive && setStatus('saved')).catch(() => alive && setStatus('offline'))
        }
      } catch {
        if (!alive) return
        const local = loadLocal()
        setCore(local || buildOrg())
        setStatus('offline')
      } finally {
        if (alive) setLoaded(true)
      }
    })()
    return () => { alive = false }
  }, [])

  // ---- Persist edits (debounced) to MongoDB + localStorage ----
  useEffect(() => {
    if (!core) return
    if (skipSave.current) { skipSave.current = false; return }
    saveLocal(core)
    setStatus('saving')
    const t = setTimeout(async () => {
      try { await saveOrg(core); setStatus('saved') }
      catch { setStatus('offline') }
    }, 600)
    return () => clearTimeout(t)
  }, [core])

  const derived = useMemo(() => (core ? computeDerived(core) : { byId: {}, stats: [] }), [core])
  const { byId, stats } = derived

  const q = query.trim().toLowerCase()
  const searching = q.length > 0
  const matchOf = useCallback(
    (p) => (!searching ? null : `${p.name} ${p.role} ${p.dept} ${p.location}`.toLowerCase().includes(q)),
    [searching, q]
  )
  const deptHasMatch = useCallback(
    (d) => matchOf(d.manager) === true || d.team.some((m) => matchOf(m) === true),
    [matchOf]
  )

  // ---- collapse (keyed by department id) ----
  const toggleDept = (did) =>
    setCollapsed((prev) => {
      const next = new Set(prev)
      next.has(did) ? next.delete(did) : next.add(did)
      return next
    })
  const expandAll = () => setCollapsed(new Set())
  const collapseAll = () => setCollapsed(new Set((core?.departments || []).map((d) => d.did)))
  const isCollapsed = (did) => !searching && collapsed.has(did)

  const openPerson = (id) => setSelectedId(id)
  const closeDrawer = () => setSelectedId(null)

  // ---- zoom ----
  const clampZoom = (z) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, Math.round(z * 100) / 100))
  const zoomIn = () => setZoom((z) => clampZoom(z + ZOOM_STEP))
  const zoomOut = () => setZoom((z) => clampZoom(z - ZOOM_STEP))
  const zoomReset = () => setZoom(1)
  const zoomTo = (z) => setZoom(clampZoom(z))

  // ========================================================
  // EDIT operations (all immutable, trigger a save)
  // ========================================================
  const patchPerson = useCallback((id, patch) => {
    setCore((prev) => {
      const upd = (p) => (p.id === id ? { ...p, ...patch } : p)
      return {
        ceo: upd(prev.ceo),
        cfo: upd(prev.cfo),
        departments: prev.departments.map((d) => ({
          ...d,
          manager: upd(d.manager),
          team: d.team.map(upd),
        })),
      }
    })
  }, [])

  const renameDept = useCallback((did, name) => {
    setCore((prev) => ({
      ...prev,
      departments: prev.departments.map((d) =>
        d.did !== did ? d : {
          ...d,
          name,
          manager: { ...d.manager, role: `${name} Manager`, dept: name },
          team: d.team.map((m) => ({ ...m, dept: name })),
        }
      ),
    }))
  }, [])

  const setDeptEmoji = useCallback((did, emoji) => {
    setCore((prev) => ({
      ...prev,
      departments: prev.departments.map((d) => (d.did === did ? { ...d, emoji } : d)),
    }))
  }, [])

  const addMember = useCallback((did) => {
    setCore((prev) => {
      const id = maxId(prev) + 1
      return {
        ...prev,
        departments: prev.departments.map((d) => {
          if (d.did !== did) return d
          const m = {
            id, name: 'New Employee', role: 'Team Member', kind: 'TEAM', dept: d.name,
            color: d.color, email: `employee.${id}@henryharvin.com`, location: 'Remote',
            since: '2026', managerId: d.manager.id,
          }
          return {
            ...d,
            team: [...d.team, m],
            manager: { ...d.manager, teamIds: [...(d.manager.teamIds || []), id] },
          }
        }),
      }
    })
  }, [])

  const removeMember = useCallback((did, memberId) => {
    setSelectedId((sel) => (sel === memberId ? null : sel))
    setCore((prev) => ({
      ...prev,
      departments: prev.departments.map((d) =>
        d.did !== did ? d : {
          ...d,
          team: d.team.filter((m) => m.id !== memberId),
          manager: { ...d.manager, teamIds: (d.manager.teamIds || []).filter((i) => i !== memberId) },
        }
      ),
    }))
  }, [])

  const addDept = useCallback(() => {
    setCore((prev) => {
      const id = maxId(prev) + 1
      const did = nextDeptId(prev)
      const color = deptColor(prev.departments.length)
      const manager = {
        id, name: 'New Manager', role: 'New Department Manager', kind: 'MANAGER',
        dept: 'New Department', color, email: emailFor('New Manager'), location: 'Noida HQ',
        since: '2026', managerId: null, teamIds: [],
      }
      const dept = { did, name: 'New Department', emoji: emojiForNewDept(prev), color, manager, team: [] }
      return { ...prev, departments: [...prev.departments, dept] }
    })
  }, [])

  const removeDept = useCallback((did) => {
    setCore((prev) => {
      const dept = prev.departments.find((d) => d.did === did)
      if (dept) {
        const ids = new Set([dept.manager.id, ...dept.team.map((m) => m.id)])
        setSelectedId((sel) => (ids.has(sel) ? null : sel))
      }
      return { ...prev, departments: prev.departments.filter((d) => d.did !== did) }
    })
  }, [])

  const resetData = useCallback(() => {
    if (!window.confirm('Reset the whole chart to the default Henry Harvin data? This overwrites your saved edits.')) return
    const fresh = buildOrg()
    setCollapsed(new Set())
    setSelectedId(null)
    setCore(fresh) // triggers save
  }, [])

  // ---- print & keyboard ----
  const handlePrint = () => {
    setQuery('')
    setCollapsed(new Set())
    setSelectedId(null)
    setTimeout(() => window.print(), 60)
  }
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') closeDrawer()
      if (view === 'flow' && !editMode && (e.key === '+' || e.key === '=')) zoomIn()
      if (view === 'flow' && !editMode && (e.key === '-' || e.key === '_')) zoomOut()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [view, editMode])

  if (!core) {
    return <div className="loading">Loading organization…</div>
  }

  const { ceo, cfo, departments } = core
  const selected = selectedId != null ? byId[selectedId] : null

  return (
    <>
      <Header
        view={view}
        onView={setView}
        editMode={editMode}
        onToggleEdit={() => setEditMode((v) => !v)}
        status={status}
        query={query}
        onQuery={setQuery}
        onExpandAll={expandAll}
        onCollapseAll={collapseAll}
        onPrint={handlePrint}
        onReset={resetData}
      />

      <div className="print-title">
        <h1>Henry Harvin — Organization Hierarchy</h1>
        <p>FY 2026 · Executive Leadership &amp; {departments.length} Departments</p>
      </div>

      <Stats stats={stats} />

      {view === 'grid' ? (
        <>
          <Leadership
            ceo={ceo} cfo={cfo} onOpen={openPerson} matchOf={matchOf}
            editMode={editMode} onPatch={patchPerson}
          />
          <div className="section-head">
            <h2>Departments · {departments.length} Teams</h2>
            <div className="rule" />
          </div>
          <div className="dept-grid">
            {departments.map((d) => (
              <DepartmentCard
                key={d.did}
                dept={d}
                editMode={editMode}
                collapsed={isCollapsed(d.did)}
                onToggle={() => toggleDept(d.did)}
                onOpen={openPerson}
                matchOf={matchOf}
                deptDim={searching && !deptHasMatch(d)}
                onRenameDept={(name) => renameDept(d.did, name)}
                onRemoveDept={() => removeDept(d.did)}
                onSetEmoji={(emoji) => setDeptEmoji(d.did, emoji)}
                onPatchPerson={patchPerson}
                onAddMember={() => addMember(d.did)}
                onRemoveMember={(mid) => removeMember(d.did, mid)}
              />
            ))}

            {editMode && (
              <button className="dept add-dept" onClick={addDept}>
                <div className="add-plus">＋</div>
                <div>Add Department</div>
              </button>
            )}
          </div>
        </>
      ) : (
        <FlowChart
          ceo={ceo} cfo={cfo} departments={departments}
          onOpen={openPerson} matchOf={matchOf}
          collapsedSet={collapsed} onToggleDept={toggleDept} searching={searching}
          zoom={zoom} onZoomIn={zoomIn} onZoomOut={zoomOut} onZoomReset={zoomReset} onZoomTo={zoomTo}
        />
      )}

      <footer>Henry Harvin © 2026 · Interactive Org Chart · {editMode ? 'Editing — changes save automatically' : 'Click any person for a full profile'}</footer>

      <PersonDrawer
        person={selected}
        org={{ ceo, cfo, departments, byId }}
        onOpen={openPerson}
        onClose={closeDrawer}
        editMode={editMode}
        onPatch={patchPerson}
        onRemoveMember={(mid) => {
          const d = departments.find((dd) => dd.team.some((m) => m.id === mid))
          if (d) removeMember(d.did, mid)
        }}
      />
    </>
  )
}

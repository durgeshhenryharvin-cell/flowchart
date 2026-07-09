import { useRef, useCallback, useLayoutEffect } from 'react'
import { initials } from '../data.js'

function cls(...parts) {
  return parts.filter(Boolean).join(' ')
}

export default function FlowChart({
  ceo, cfo, departments, onOpen, matchOf,
  collapsedSet, onToggleDept, searching,
  zoom, onZoomIn, onZoomOut, onZoomReset, onZoomTo,
}) {
  const scrollRef = useRef(null)
  const canvasRef = useRef(null)

  // ----- Fit to screen: scale so the whole (unscaled) canvas fits the viewport -----
  const fit = useCallback(() => {
    const sc = scrollRef.current
    const cv = canvasRef.current
    if (!sc || !cv) return
    // offsetWidth/Height ignore the CSS transform, so they are the natural size.
    const availW = sc.clientWidth - 24
    const availH = sc.clientHeight - 24
    const z = Math.min(availW / cv.offsetWidth, availH / cv.offsetHeight, 1.6)
    onZoomTo(z)
    // recentre horizontally after the scale settles
    requestAnimationFrame(() => { sc.scrollLeft = (sc.scrollWidth - sc.clientWidth) / 2 })
  }, [onZoomTo])

  // Auto-fit once when the flow view mounts.
  useLayoutEffect(() => {
    const id = requestAnimationFrame(fit)
    return () => cancelAnimationFrame(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ----- Pan by dragging the canvas -----
  const drag = useRef({ active: false, moved: false, x: 0, y: 0, sl: 0, st: 0 })

  const onMouseDown = (e) => {
    if (e.button !== 0) return
    const sc = scrollRef.current
    drag.current = { active: true, moved: false, x: e.clientX, y: e.clientY, sl: sc.scrollLeft, st: sc.scrollTop }
    sc.classList.add('grabbing')
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
  }
  const onMouseMove = (e) => {
    const d = drag.current
    if (!d.active) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) d.moved = true
    const sc = scrollRef.current
    sc.scrollLeft = d.sl - dx
    sc.scrollTop = d.st - dy
  }
  const onMouseUp = () => {
    drag.current.active = false
    scrollRef.current?.classList.remove('grabbing')
    window.removeEventListener('mousemove', onMouseMove)
    window.removeEventListener('mouseup', onMouseUp)
  }
  // If the user actually dragged, swallow the click so a card isn't opened.
  const onClickCapture = (e) => {
    if (drag.current.moved) { e.stopPropagation(); e.preventDefault(); drag.current.moved = false }
  }

  const leadCard = (p) => (
    <div
      className={cls('flead', matchOf(p) === false && 'dim', matchOf(p) === true && 'match-hl')}
      onClick={() => onOpen(p.id)}
    >
      <div className="rankbar" style={{ background: p.color }} />
      <div className="favatar" style={{ background: p.color }}>{initials(p.name)}</div>
      <div className="fname">{p.name}</div>
      <div className="frole">{p.role}</div>
      <span className="ftag" style={{ background: p.color }}>{p.kind}</span>
    </div>
  )

  return (
    <div className="flow">
      {/* Zoom + fit toolbar */}
      <div className="zoombar">
        <button className="zbtn" onClick={onZoomOut} title="Zoom out (-)">−</button>
        <button className="zlevel" onClick={onZoomReset} title="Reset to 100%">{Math.round(zoom * 100)}%</button>
        <button className="zbtn" onClick={onZoomIn} title="Zoom in (+)">+</button>
        <button className="zbtn fit" onClick={fit} title="Fit to screen">⤢</button>
      </div>

      <div
        className="flow-scroll"
        ref={scrollRef}
        onMouseDown={onMouseDown}
        onClickCapture={onClickCapture}
      >
        <div className="flow-canvas" ref={canvasRef} style={{ transform: `scale(${zoom})` }}>
          {/* Leadership (CEO + CFO, equal) */}
          <div className="fleadership">
            {leadCard(ceo)}
            <div className="feq"><span>EQUAL</span></div>
            {leadCard(cfo)}
          </div>
          <div className="fbus" />

          {/* Department tree */}
          <div className="tree">
            <ul className="branch">
              {departments.map((d) => {
                const collapsed = !searching && collapsedSet.has(d.did)
                const total = d.team.length + 1
                const mgrMatch = matchOf(d.manager)
                return (
                  <li className="tnode" key={d.name}>
                    <div
                      className={cls('fdept', mgrMatch === false && 'dim', mgrMatch === true && 'match-hl')}
                      onClick={() => onOpen(d.manager.id)}
                    >
                      <div className="rankbar" style={{ background: d.color }} />
                      <div className="fdept-top">
                        <div className="d-ico" style={{ background: d.color + '33' }}>{d.emoji}</div>
                        <div className="fdept-name">{d.name}</div>
                        <div className="fcount" style={{ background: d.color }}>{total}</div>
                      </div>
                      <div className="fmgr">
                        <div className="favatar sm" style={{ background: d.color }}>{initials(d.manager.name)}</div>
                        <div>
                          <div className="fmgr-name">{d.manager.name}</div>
                          <div className="fmgr-role">Manager</div>
                        </div>
                      </div>
                      <button
                        className="ftoggle"
                        onClick={(e) => { e.stopPropagation(); onToggleDept(d.did) }}
                        title={collapsed ? 'Show team' : 'Hide team'}
                      >{collapsed ? '+' : '−'}</button>
                    </div>

                    {!collapsed && (
                      <ul className="branch sub">
                        {d.team.map((m) => {
                          const mm = matchOf(m)
                          return (
                            <li className="tnode leaf" key={m.id}>
                              <div
                                className={cls('fmember', mm === false && 'dim', mm === true && 'match-hl')}
                                onClick={() => onOpen(m.id)}
                              >
                                <div className="mini" style={{ background: d.color }}>{initials(m.name)}</div>
                                <div>
                                  <div className="fm-name">{m.name}</div>
                                  <div className="fm-role">{m.role}</div>
                                </div>
                              </div>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

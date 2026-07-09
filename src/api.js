// Talks to the Express + MongoDB backend. Falls back to localStorage
// so the app still works if the server / database is offline.

const LS_KEY = 'hh-org-v1'

export function loadLocal() {
  try {
    const raw = localStorage.getItem(LS_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}
export function saveLocal(core) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(core)) } catch {}
}

export async function loadOrg() {
  const res = await fetch('/api/org')
  if (!res.ok) throw new Error('load failed: ' + res.status)
  const data = await res.json()
  return data && data.core ? data.core : null
}

export async function saveOrg(core) {
  const res = await fetch('/api/org', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ core }),
  })
  if (!res.ok) throw new Error('save failed: ' + res.status)
  return res.json()
}

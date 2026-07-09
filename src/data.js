// ============================================================
// Henry Harvin org data — 2 equal leaders (CEO + CFO) +
// 25 departments, each with a manager and a team.
// Exposes a single buildOrg() that returns a fully linked model.
// ============================================================

// [name, emoji, team-role word, team size]
export const DEPT_DEFS = [
  ['Academics', '🎓', 'Academic', 5],
  ['Course Delivery', '📚', 'Training', 5],
  ['Curriculum Design', '📝', 'Curriculum', 4],
  ['Admissions & Counseling', '🎯', 'Counseling', 5],
  ['Sales', '💼', 'Sales', 5],
  ['Corporate / B2B', '🏢', 'Account', 4],
  ['Marketing', '📣', 'Marketing', 5],
  ['Digital Marketing', '🌐', 'Digital', 5],
  ['SEO & Growth', '📈', 'Growth', 4],
  ['Content', '✍️', 'Content', 4],
  ['Social Media', '📱', 'Social', 3],
  ['Technology', '💻', 'Engineering', 5],
  ['Product', '🧩', 'Product', 4],
  ['Design & UX', '🎨', 'Design', 4],
  ['IT & Infrastructure', '🖧', 'IT', 3],
  ['Data & Analytics', '📊', 'Data', 4],
  ['Student Success', '🌟', 'Success', 5],
  ['Customer Support', '🎧', 'Support', 5],
  ['Placement & Careers', '🧭', 'Placement', 4],
  ['Human Resources', '👥', 'HR', 4],
  ['Recruitment', '🔎', 'Talent', 3],
  ['Learning & Dev', '🧠', 'L&D', 3],
  ['Finance', '💰', 'Finance', 4],
  ['Operations', '⚙️', 'Operations', 4],
  ['Quality Assurance', '✅', 'Quality', 3],
]

const FIRST = ['Aarav','Priya','Rohan','Neha','Vikram','Ananya','Karan','Isha','Arjun','Meera',
  'Rahul','Sneha','Aditya','Pooja','Nikhil','Divya','Sameer','Ritu','Manish','Kavya',
  'Varun','Shreya','Amit','Tanvi','Rajesh','Anjali','Deepak','Simran','Harsh','Nisha',
  'Suresh','Payal','Gaurav','Riya','Vivek','Aisha','Naveen','Sanya','Kunal','Trisha',
  'Daniel','Sophia','Marcus','Elena','Omar','Grace','Leo','Maya','Ethan','Zara']
const LAST = ['Sharma','Verma','Nair','Reddy','Iyer','Gupta','Malhotra','Kapoor','Bose','Joshi',
  'Menon','Rao','Chopra','Sethi','Bhat','Khanna','Desai','Pillai','Sinha','Kaur',
  'Ahuja','Mehta','Patel','Das','Chauhan','Bansal']

const CITIES = ['Noida HQ','Delhi','Bengaluru','Mumbai','Hyderabad','Chennai','Pune','Remote','Gurugram','Kolkata','London','Dubai']
const YEARS = ['2016','2017','2018','2019','2020','2021','2022','2023']
const TEAM_ROLE_SUFFIX = ['Lead','Executive','Associate','Specialist','Analyst']

export function initials(name) {
  const parts = (name || '?').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  return parts.map((w) => w[0]).slice(0, 2).join('').toUpperCase()
}
export function deptColor(i) {
  return `hsl(${Math.round((i * 360) / 25)}, 62%, 62%)`
}
export function emailFor(name) {
  const slug = name.toLowerCase().replace(/[^a-z ]/g, '').trim().split(/\s+/).filter(Boolean).join('.')
  return (slug || 'user') + '@henryharvin.com'
}

export function buildOrg() {
  let ni = 0
  const usedNames = new Set()
  const nextName = () => {
    let n, a = ni, b = ni
    do {
      n = FIRST[a % FIRST.length] + ' ' + LAST[b % LAST.length]
      a += 1; b += 3
    } while (usedNames.has(n))
    usedNames.add(n)
    ni += 1
    return n
  }

  let idc = 1
  const byId = {}
  const person = (o) => { o.id = idc++; byId[o.id] = o; return o }

  const ceo = person({ name: 'Rajesh Malhotra', role: 'Chief Executive Officer', kind: 'CEO',
    dept: 'Executive Office', email: 'rajesh.malhotra@henryharvin.com', location: 'Noida HQ', since: '2013', color: 'var(--ceo)' })
  const cfo = person({ name: 'Sophia Menon', role: 'Chief Financial Officer', kind: 'CFO',
    dept: 'Executive Office', email: 'sophia.menon@henryharvin.com', location: 'Noida HQ', since: '2014', color: 'var(--cfo)' })
  usedNames.add(ceo.name); usedNames.add(cfo.name)

  let cityI = 0, yearI = 0, did = 0
  const departments = DEPT_DEFS.map(([name, emoji, word, size], i) => {
    const color = deptColor(i)
    const manager = person({
      name: nextName(), role: `${name} Manager`, kind: 'MANAGER', dept: name, color,
      email: '', location: CITIES[cityI++ % CITIES.length], since: YEARS[yearI++ % YEARS.length],
      managerId: null,
    })
    manager.email = emailFor(manager.name)
    const team = []
    for (let t = 0; t < size; t++) {
      const m = person({
        name: nextName(), role: `${word} ${TEAM_ROLE_SUFFIX[t % TEAM_ROLE_SUFFIX.length]}`,
        kind: 'TEAM', dept: name, color, email: '',
        location: CITIES[cityI++ % CITIES.length], since: YEARS[(yearI++ + 2) % YEARS.length],
        managerId: manager.id,
      })
      m.email = emailFor(m.name)
      team.push(m)
    }
    manager.teamIds = team.map((x) => x.id)
    return { did: 'd' + (++did), name, emoji, color, manager, team }
  })

  return { ceo, cfo, departments }
}

// ---- Derived data (byId lookup + stat tiles) computed from the core model ----
export function computeDerived(core) {
  const byId = {}
  const add = (p) => { byId[p.id] = p }
  add(core.ceo); add(core.cfo)
  core.departments.forEach((d) => { add(d.manager); d.team.forEach(add) })

  const totalTeam = core.departments.reduce((s, d) => s + d.team.length, 0)
  const locations = new Set(Object.values(byId).map((p) => p.location))
  const stats = [
    { num: 2 + core.departments.length + totalTeam, lbl: 'Total People', ico: '👥' },
    { num: core.departments.length, lbl: 'Departments', ico: '🏢' },
    { num: 2, lbl: 'Co-Leaders', ico: '⭐' },
    { num: core.departments.length, lbl: 'Managers', ico: '🧭' },
    { num: totalTeam, lbl: 'Team Members', ico: '🧑‍💻' },
    { num: locations.size, lbl: 'Locations', ico: '🌍' },
  ]
  return { byId, stats }
}

// Highest person id currently in use (for generating new unique ids).
export function maxId(core) {
  let m = 0
  const consider = (p) => { if (p.id > m) m = p.id }
  consider(core.ceo); consider(core.cfo)
  core.departments.forEach((d) => { consider(d.manager); d.team.forEach(consider) })
  return m
}

// Next department id like "d26".
export function nextDeptId(core) {
  let m = 0
  core.departments.forEach((d) => {
    const n = parseInt(String(d.did).replace(/\D/g, ''), 10)
    if (!isNaN(n) && n > m) m = n
  })
  return 'd' + (m + 1)
}

const NEW_EMOJIS = ['🏬', '🧱', '🚀', '🔧', '🗂️', '🧪', '🛰️', '🎬', '🧭', '🔬']
export function emojiForNewDept(core) {
  return NEW_EMOJIS[core.departments.length % NEW_EMOJIS.length]
}

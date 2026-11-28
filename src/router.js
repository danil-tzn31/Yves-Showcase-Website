import { gsap, reducedMotion } from './lib/smooth.js'
import { ERAS, byId } from './data/eras.js'
import { playTransition } from './ui/transitions.js'

/*
 * Rooms are full-screen sections. Only one is visible at a time.
 * A room is { id, el, mount(), enter(), leave() }. mount() runs once, the first time it is shown.
 */

const rooms = new Map()
const visited = new Set(readVisited())
const slugOf = id => (id === 'ring' ? 'ring' : byId[id].slug)
const idOf = slug => (slug === 'ring' || !slug ? 'ring' : ERAS.find(e => e.slug === slug)?.id ?? 'ring')

let current = null
let busy = false
let wipe

export const getCurrent = () => current
export const isVisited = id => visited.has(id)

export function register(room) {
  rooms.set(room.id, room)
}

export function nextOf(id) {
  const i = ERAS.findIndex(e => e.id === id)
  return i < 0 || i === ERAS.length - 1 ? 'ring' : ERAS[i + 1].id
}

export function start(container) {
  wipe = document.createElement('div')
  wipe.className = 'wipe'
  wipe.setAttribute('aria-hidden', 'true')
  document.body.append(wipe)

  rooms.forEach(room => {
    room.el.classList.add('room')
    room.el.dataset.room = room.id
    room.el.hidden = true
    container.append(room.el)
  })

  addEventListener('hashchange', () => go(idOf(location.hash.slice(1))))
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && current !== 'ring') go('ring')
  })
  document.addEventListener('click', e => {
    const link = e.target.closest('[data-go]')
    if (!link) return
    e.preventDefault()
    const r = link.getBoundingClientRect()
    go(link.dataset.go, { x: r.left + r.width / 2, y: r.top + r.height / 2 })
  })

  show(idOf(location.hash.slice(1)))
}

function show(id) {
  const from = current
  const prev = current && rooms.get(current)
  if (prev) {
    prev.leave?.()
    prev.el.hidden = true
  }

  const room = rooms.get(id)
  if (!room.mounted) {
    room.mount?.()
    room.mounted = true
  }
  room.el.hidden = false
  current = id
  document.body.dataset.era = id

  if (id !== 'ring') {
    visited.add(id)
    saveVisited()
  }
  if (location.hash.slice(1) !== slugOf(id)) {
    history.replaceState(null, '', `#${slugOf(id)}`)
  }
  room.enter?.({ from })
  dispatchEvent(new CustomEvent('room:change', { detail: { id } }))
}

/** Move to a room with a circular wipe that grows from (x, y). */
export function go(id, { x = innerWidth / 2, y = innerHeight / 2 } = {}) {
  if (busy || id === current || !rooms.has(id)) return
  busy = true

  const color = id === 'ring' ? getVar('--paper') : getVar(`--${id}-bg`)
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))

  if (reducedMotion) {
    gsap.timeline({ onComplete: () => (busy = false) })
      .set(wipe, { background: color, clipPath: 'none', opacity: 0 })
      .to(wipe, { opacity: 1, duration: 0.2 })
      .add(() => show(id))
      .to(wipe, { opacity: 0, duration: 0.2 })
    return
  }

  // each era has its own way in and out: going into a room uses that room's, coming back uses the one you leave
  const theme = id === 'ring' ? current : id
  const tl = playTransition(theme, () => show(id), { x, y, id, into: id !== 'ring' })
  if (tl) {
    tl.add(() => (busy = false))
    return
  }

  gsap.timeline({ onComplete: () => (busy = false) })
    .set(wipe, { background: color, opacity: 1, clipPath: `circle(0px at ${x}px ${y}px)` })
    .to(wipe, { clipPath: `circle(${radius}px at ${x}px ${y}px)`, duration: 0.8, ease: 'power3.inOut' })
    .add(() => show(id))
    .to(wipe, { opacity: 0, duration: 0.5, ease: 'power1.out' })
}

function getVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

function readVisited() {
  try {
    return JSON.parse(sessionStorage.getItem('yves:visited') || '[]')
  } catch {
    return []
  }
}
function saveVisited() {
  try {
    sessionStorage.setItem('yves:visited', JSON.stringify([...visited]))
  } catch {
    /* storage unavailable: visited state lasts for this page view only */
  }
}

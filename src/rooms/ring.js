import { gsap, reducedMotion } from '../lib/smooth.js'
import { ERAS, year } from '../data/eras.js'
import { picture } from '../lib/picture.js'
import { go } from '../router.js'
import { pointer } from '../ui/cursor.js'
import { logoSVG } from '../ui/logo.js'
import '../styles/ring.css'

const STEP = 360 / ERAS.length
// where her face is in each backdrop photo, so a wide screen never crops her head off
const FOCUS = { loop: '50% 35%', idid: '50% 10%', soft: '55% 33%', nail: '50% 30%' }

/*
 * The hub. One portal per era sits on a dotted ring. Scroll, drag or use the arrow keys to turn it;
 * the portal at the top is the active one and tints the page. Click a portal to enter that room.
 */
export function createRing() {
  const el = document.createElement('section')
  el.id = 'ring'
  el.setAttribute('aria-label', 'Choose a release')

  let rot = 0
  let target = 0
  let active = -1
  let portals = []
  let snapTimer
  let drag = null
  let dragged = false
  const fish = { x: innerWidth * 0.3, y: innerHeight * 0.7, vx: 0, vy: 0, t: 0 }
  let fishEl, ghost, yearEl, wrap

  function mount() {
    el.innerHTML = `
      <div class="ring__bg" aria-hidden="true">
        ${ERAS.map(e => `<div class="ring__bgimg" data-id="${e.id}" style="--focus:${FOCUS[e.id] || '50% 30%'}">${picture(e.cover, { sizes: '100vw', className: 'ring__bgpic', loading: 'eager' })}</div>`).join('')}
      </div>
      <div class="ring__ghost" aria-hidden="true"><span></span></div>
      <div class="ring__wrap">
        <svg class="ring__line" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49.5" pathLength="120"/></svg>
        <div class="ring__center">
          ${logoSVG({ className: 'ring__logo' })}
          <span class="ring__year label"></span>
        </div>
        <ul class="ring__portals">
          ${ERAS.map(
            (e, i) => `
            <li class="portal" style="--i:${i}">
              <a class="portal__link" href="#${e.slug}" data-cursor="enter" aria-label="${e.name}, ${year(e)}">
                <svg class="portal__ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48.5" pathLength="40"/></svg>
                ${picture(e.cover, { sizes: '160px', className: 'portal__img', loading: 'eager' })}
              </a>
              <span class="portal__name label" aria-hidden="true">${e.name}</span>
            </li>`
          ).join('')}
        </ul>
      </div>
      <p class="ring__hint label">scroll · drag · enter</p>
      <img class="ring__fish" src="${import.meta.env.BASE_URL}img/goldfish.png" alt="" aria-hidden="true">
    `
    wrap = el.querySelector('.ring__wrap')
    ghost = el.querySelector('.ring__ghost span')
    yearEl = el.querySelector('.ring__year')
    fishEl = el.querySelector('.ring__fish')
    portals = [...el.querySelectorAll('.portal')]

    portals.forEach((p, i) => {
      const link = p.querySelector('a')
      link.addEventListener('click', e => {
        e.preventDefault()
        if (dragged) return
        if (i !== active) {
          target = nearest(-i * STEP)
          return
        }
        const r = link.getBoundingClientRect()
        go(ERAS[i].id, { x: r.left + r.width / 2, y: r.top + r.height / 2 })
      })
      link.addEventListener('focus', () => (target = nearest(-i * STEP)))
    })

    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('pointerdown', e => {
      drag = { x: e.clientX, y: e.clientY, start: target }
      dragged = false
    })
    addEventListener('pointermove', e => {
      if (!drag) return
      const dx = e.clientX - drag.x
      if (Math.abs(dx) > 6) dragged = true
      target = drag.start + dx * 0.3
    })
    addEventListener('pointerup', () => {
      if (!drag) return
      drag = null
      snap(0)
      setTimeout(() => (dragged = false))
    })
    addEventListener('keydown', onKey)
    addEventListener('resize', size)
    size()
  }

  // shortest equivalent angle to a, relative to the current target
  const nearest = a => a + Math.round((target - a) / 360) * 360

  function snap(delay = 140) {
    clearTimeout(snapTimer)
    snapTimer = setTimeout(() => (target = Math.round(target / STEP) * STEP), delay)
  }

  function onWheel(e) {
    e.preventDefault()
    target -= (e.deltaY + e.deltaX) * 0.15
    snap()
  }

  function onKey(e) {
    if (el.hidden) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') target = Math.round(target / STEP) * STEP - STEP
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') target = Math.round(target / STEP) * STEP + STEP
    else if (e.key === 'Enter' && !e.target.closest('a,button')) go(ERAS[active].id)
  }

  function size() {
    const d = Math.min(innerWidth * 0.8, innerHeight * 0.64)
    el.style.setProperty('--d', `${d}px`)
    el.style.setProperty('--p', `${Math.max(76, Math.min(d * 0.27, 160))}px`)
  }

  function frame() {
    rot += (target - rot) * (reducedMotion ? 1 : 0.1)
    const r = wrap.offsetWidth / 2
    let best = 0
    let bestD = Infinity

    portals.forEach((p, i) => {
      const deg = -90 + i * STEP + rot
      const a = (deg * Math.PI) / 180
      const depth = (1 - Math.sin(a)) / 2 // 1 at top, 0 at bottom
      p.style.transform = `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r}px) scale(${0.78 + depth * 0.42})`
      p.style.zIndex = Math.round(depth * 10)
      // angular distance from the top of the ring (deg = -90)
      const d = Math.abs((((deg + 90) % 360) + 540) % 360 - 180)
      if (d < bestD) {
        bestD = d
        best = i
      }
    })

    if (best !== active) setActive(best)
    if (!reducedMotion) swim()
  }

  function setActive(i) {
    active = i
    const e = ERAS[i]
    portals.forEach((p, j) => p.classList.toggle('is-active', j === i))
    // long names stack, one word per line, so they fit behind the ring
    ghost.innerHTML = e.name.length > 6 ? e.name.split(' ').join('<br>') : e.name
    el.querySelectorAll('.ring__bgimg').forEach(b => b.classList.toggle('is-on', b.dataset.id === e.id))
    yearEl.textContent = `${e.type} · ${year(e)}`
    el.style.setProperty('--tint', `var(--${e.id}-bg)`)
    el.style.setProperty('--tint-a', `var(--${e.id}-a)`)
    // ink and paper follow the era too, so a dark era (Nail) turns the whole ring light-on-dark
    el.style.setProperty('--ink', `var(--${e.id}-ink)`)
    el.style.setProperty('--paper', `var(--${e.id}-bg)`)
    // the big name behind the ring is set in that era's own font
    el.dataset.active = e.id
    gsap.fromTo(ghost, { yPercent: 12, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: 'power3.out' })
  }

  // the goldfish trails the pointer, or wanders when there is none
  function swim() {
    fish.t += 0.02
    const tx = pointer.active ? pointer.x - 60 : innerWidth / 2 + Math.cos(fish.t * 0.6) * innerWidth * 0.32
    const ty = pointer.active ? pointer.y + 34 : innerHeight / 2 + Math.sin(fish.t * 0.9) * innerHeight * 0.26
    fish.vx = (fish.vx + (tx - fish.x) * 0.004) * 0.9
    fish.vy = (fish.vy + (ty - fish.y) * 0.004) * 0.9
    fish.x += fish.vx
    fish.y += fish.vy + Math.sin(fish.t * 4) * 0.35
    const flip = fish.vx < -0.2 ? -1 : 1
    const tilt = Math.max(-20, Math.min(20, fish.vy * 2)) * flip
    fishEl.style.transform = `translate(${fish.x - 60}px, ${fish.y - 36}px) scaleX(${flip}) rotate(${tilt}deg)`
  }

  return {
    id: 'ring',
    el,
    mount,
    enter({ from } = {}) {
      // coming back from a room: that room's portal is already at the top
      const i = ERAS.findIndex(e => e.id === from)
      if (i >= 0) rot = target = nearest(-i * STEP)
      gsap.ticker.add(frame)
      if (!reducedMotion) {
        gsap.from(portals.map(p => p.querySelector('.portal__link')), { scale: 0, opacity: 0, duration: 0.8, ease: 'back.out(1.6)', stagger: 0.06, delay: 0.2, clearProps: 'opacity' })
      }
    },
    leave() {
      gsap.ticker.remove(frame)
    }
  }
}

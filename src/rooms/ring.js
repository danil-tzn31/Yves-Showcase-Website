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
 * The hub. One portal per era sits on a dotted ring that turns slowly on its own (scroll, drag or the arrow keys turn it too);
 * the portal passing the top is the active one and sets the backdrop. Click any portal to enter that room.
 */
export function createRing() {
  const el = document.createElement('section')
  el.id = 'ring'
  el.setAttribute('aria-label', 'Choose a release')

  let rot = 0
  let target = 0
  let active = -1
  let portals = []
  let drag = null
  let dragged = false
  const fish = { x: innerWidth * 0.3, y: innerHeight * 0.7, vx: 0, vy: 0, t: 0 }
  let fishEl, ghost, yearEl, wrap
  let held = false // the pointer is resting on a photo, so the slow turn pauses
  let spin = 0 // extra degrees per frame from a swipe, fading out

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
      <p class="ring__hint label">${matchMedia('(hover: none)').matches ? 'tap a photo to enter' : 'click a photo to enter'}</p>
      <img class="ring__fish" src="${import.meta.env.BASE_URL}img/goldfish.webp" alt="" aria-hidden="true">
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
        // every photo is a door: click it and you're in
        const r = link.getBoundingClientRect()
        go(ERAS[i].id, { x: r.left + r.width / 2, y: r.top + r.height / 2 })
      })
      // the ring holds still while you aim at a photo, so it's easy to hit
      link.addEventListener('pointerenter', e => e.pointerType === 'mouse' && (held = true))
      link.addEventListener('pointerleave', () => (held = false))
      link.addEventListener('focus', () => (held = true))
      link.addEventListener('blur', () => (held = false))
    })

    el.addEventListener('wheel', onWheel, { passive: false })
    // drag or swipe in any direction: right or down turns it clockwise, left or up turns it back
    const along = e => e.clientX + e.clientY
    el.addEventListener('pointerdown', e => {
      drag = { p: along(e), start: target, trail: [{ p: along(e), t: performance.now() }] }
      dragged = false
      spin = 0
    })
    addEventListener('pointermove', e => {
      if (!drag) return
      const d = along(e) - drag.p
      if (Math.abs(d) > 6) dragged = true
      target = drag.start + d * 0.3
      // keep the last tenth of a second of the gesture, to read the finger's speed on release
      const now = performance.now()
      drag.trail.push({ p: along(e), t: now })
      while (drag.trail.length > 2 && now - drag.trail[0].t > 100) drag.trail.shift()
    })
    addEventListener('pointerup', () => {
      if (!drag) return
      // a swipe flings the ring: the faster the swipe, the faster it spins, then it eases back to the gentle turn
      const tr = drag.trail
      const first = tr[0], last = tr[tr.length - 1]
      const dt = last.t - first.t
      if (dragged && dt > 0 && performance.now() - last.t < 100) {
        const v = ((last.p - first.p) * 0.3) / dt // degrees per ms
        spin = Math.max(-40, Math.min(40, v * 16.7)) // degrees per frame
      }
      drag = null
      setTimeout(() => (dragged = false))
    })
    addEventListener('keydown', onKey)
    addEventListener('resize', size)
    // re-measure once the era fonts have actually arrived
    document.fonts?.ready.then(centreGhost)
    document.fonts?.addEventListener('loadingdone', centreGhost)
    size()
  }


  function onWheel(e) {
    e.preventDefault()
    target += (e.deltaY + e.deltaX) * 0.15
  }

  function onKey(e) {
    if (el.hidden || document.querySelector('dialog[open]')) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') target = Math.round(target / STEP) * STEP - STEP
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') target = Math.round(target / STEP) * STEP + STEP
    else if (e.key === 'Enter' && !e.target.closest('a,button')) go(ERAS[active].id)
  }

  function size() {
    const d = Math.min(innerWidth * 0.7, innerHeight * 0.56) // leaves room for the photos and their names to pass the edges and the hint
    el.style.setProperty('--d', `${d}px`)
    el.style.setProperty('--p', `${Math.max(84, Math.min(d * 0.3, 170))}px`)
    centreGhost()
  }

  // every font (and every OS) puts its letters somewhere different inside the line box,
  // so measure the real ink of the ghost name in this browser and shift it onto the exact centre
  const meter = document.createElement('canvas').getContext('2d')
  function centreGhost() {
    if (!ghost || !meter.measureText) return
    const cs = getComputedStyle(ghost)
    meter.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
    const lines = ghost.innerHTML.split(/<br\s*\/?>/i).map(t => t.toUpperCase())
    const m = lines.map(t => meter.measureText(t))
    if (!m[0] || m[0].fontBoundingBoxAscent === undefined) return
    const widest = m.reduce((a, b) => (b.width > a.width ? b : a))
    const ink = (widest.actualBoundingBoxRight - widest.actualBoundingBoxLeft) / 2
    const dx = widest.width / 2 - ink
    // half-leading is shared equally, so each line box is centred on the font's ascent/descent; the ink sits elsewhere
    const top = m[0], bot = m[m.length - 1]
    const box = (top.fontBoundingBoxAscent - top.fontBoundingBoxDescent) / 2
    const inkTop = top.actualBoundingBoxAscent
    const inkBot = bot.actualBoundingBoxDescent
    const lh = parseFloat(cs.lineHeight) || 0
    // centre of the ink across all lines vs the centre of the whole text block, both measured from the first baseline
    const blockMid = -box + ((lines.length - 1) * lh) / 2
    const inkMid = (-inkTop + (lines.length - 1) * lh + inkBot) / 2
    ghost.style.position = 'relative'
    ghost.style.left = `${dx.toFixed(1)}px`
    ghost.style.top = `${(blockMid - inkMid).toFixed(1)}px`
  }

  // the ring turns on its own, one full lap a minute; the release passing the top lights up the page
  const SPEED = 6 // degrees per second
  function frame() {
    // clockwise: on screen, a growing angle runs clockwise
    if (!reducedMotion && !drag && !held) target += (SPEED * gsap.ticker.deltaRatio()) / 60
    if (spin && !drag) {
      target += spin * gsap.ticker.deltaRatio()
      spin *= 0.96
      if (Math.abs(spin) < 0.02) spin = 0
    }
    rot += (target - rot) * (reducedMotion ? 1 : 0.1)
    const r = wrap.offsetWidth / 2
    let best = 0
    let bestD = Infinity

    portals.forEach((p, i) => {
      const deg = -90 + i * STEP + rot
      const a = (deg * Math.PI) / 180
      p.style.transform = `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r}px)`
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
    centreGhost()
    // fade the wrapper, not the name itself, so each era keeps its own opacity from the CSS
    gsap.fromTo(ghost, { yPercent: 12 }, { yPercent: 0, duration: 0.5, ease: 'power3.out' })
    gsap.fromTo(ghost.parentElement, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power3.out' })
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
    enter() {
      // the ring picks up where it left off; a photo you clicked is never pulled to the top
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

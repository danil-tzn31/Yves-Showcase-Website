import { gsap } from '../lib/smooth.js'
import { byId } from '../data/eras.js'

/*
 * One transition per era, used both ways: going into a room, and coming back out of it to the ring.
 * Each one covers the screen in that era's language, calls swap() while the screen is covered,
 * then uncovers. Everything is built fresh for the move and removed after.
 *   Loop       water rises with goldfish, then drains away
 *   I Did      halftone dots swell out from where you clicked, then shrink away
 *   Soft Error error windows pile up until one fills the screen, then they all close
 *   Nail       spray paint covers the screen in sweeping passes, then a cloth wipes it off, across and back
 */

const BASE = import.meta.env.BASE_URL
const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

function layer(cls, html = '') {
  const d = document.createElement('div')
  d.className = `tx ${cls}`
  d.setAttribute('aria-hidden', 'true')
  d.innerHTML = html
  document.body.append(d)
  return d
}

const THEMES = {
  loop(swap, { into }) {
    const dir = into ? 1 : -1
    const wave = cls => `<div class="tx-sea ${cls}"><svg class="tx-wave" viewBox="0 0 200 20" preserveAspectRatio="none"><path d="M0 10 C12.5 2 37.5 2 50 10 S87.5 18 100 10 S137.5 2 150 10 S187.5 18 200 10 V20 H0 Z"/></svg></div>`
    const fish = (k, size) => `<img class="tx-fish tx-fish--${k}" style="--w:${size}" src="${BASE}img/goldfish.webp" alt="">`
    const w = layer('tx--water', `${wave('tx-sea--back')}${wave('tx-sea--mid')}${fish(1, 'min(26vw, 200px)')}${fish(2, 'min(14vw, 110px)')}${wave('tx-sea--front')}`)
    const seas = [...w.querySelectorAll('.tx-sea')]
    const waves = [...w.querySelectorAll('.tx-wave')]
    // the surface keeps rolling the whole time, each layer at its own pace
    const roll = waves.map((el, i) => gsap.fromTo(el, { xPercent: i === 1 ? -50 : 0 }, { xPercent: i === 1 ? 0 : -50, duration: [3.2, 2.4, 1.9][i], ease: 'none', repeat: -1 }))
    const f1 = w.querySelector('.tx-fish--1')
    const f2 = w.querySelector('.tx-fish--2')
    const from = dir > 0 ? '-30vw' : '115vw'
    const to = dir > 0 ? '115vw' : '-30vw'
    return gsap.timeline({ onComplete: () => (roll.forEach(r => r.kill()), w.remove()) })
      // the tide comes in, deep water first
      .fromTo(seas, { yPercent: 110 }, { yPercent: 0, duration: 1.4, ease: 'power3.inOut', stagger: 0.12 })
      .fromTo(f1, { x: from, y: '58vh', scaleX: dir }, { x: to, duration: 2.6, ease: 'sine.inOut' }, 0.4)
      .to(f1, { y: '46vh', rotation: -6 * dir, duration: 0.65, ease: 'sine.inOut', yoyo: true, repeat: 3 }, 0.4)
      .fromTo(f2, { x: from, y: '30vh', scaleX: dir }, { x: to, duration: 2.3, ease: 'sine.inOut' }, 0.75)
      .to(f2, { y: '36vh', duration: 0.5, ease: 'sine.inOut', yoyo: true, repeat: 3 }, 0.75)
      .add(swap, 1.75)
      // and goes back out, front water first
      .to(seas.slice().reverse(), { yPercent: 110, duration: 1.3, ease: 'power3.inOut', stagger: 0.1 }, 1.95)
  },

  idid(swap, { x, y }) {
    const c = layer('tx--dots', '<canvas></canvas>').firstElementChild
    const W = (c.width = innerWidth)
    const H = (c.height = innerHeight)
    const g = c.getContext('2d')
    const cell = W < 700 ? 22 : 28
    const far = Math.hypot(Math.max(x, W - x), Math.max(y, H - y))
    const ink = css('--idid-a') || '#e1251b'
    const state = { p: 0 }
    // p from 0 to 1 covers (dots swell outward from the click), 1 to 2 uncovers (dots shrink, nearest first)
    const draw = () => {
      g.clearRect(0, 0, W, H)
      g.fillStyle = ink
      g.beginPath()
      for (let cy = cell / 2; cy < H + cell; cy += cell) {
        for (let cx = cell / 2; cx < W + cell; cx += cell) {
          const d = Math.hypot(cx - x, cy - y) / far // 0 near the click, 1 at the far corner
          const t = state.p <= 1 ? gsap.utils.clamp(0, 1, state.p * 1.6 - d * 0.6) : gsap.utils.clamp(0, 1, 1 - ((state.p - 1) * 1.6 - d * 0.6))
          const r = t * cell * 0.75
          if (r < 0.4) continue
          g.moveTo(cx + r, cy)
          g.arc(cx, cy, r, 0, Math.PI * 2)
        }
      }
      g.fill()
    }
    return gsap.timeline({ onComplete: () => c.parentElement.remove() })
      .to(state, { p: 1, duration: 1.15, ease: 'sine.inOut', onUpdate: draw })
      .add(swap)
      .to(state, { p: 2, duration: 1.15, ease: 'sine.inOut', onUpdate: draw }, '+=0.1')
  },

  soft(swap, { id, into }) {
    // a terminal switches on like an old screen, types its way in (or out), and switches off
    const name = byId[id]?.name ?? ''
    const file = name.toLowerCase().replace(/\s+/g, '_')
    const lines = into
      ? [`C:\\YVES> run ${file}.exe`, 'loading room...', '[##########] 100%', 'emotional latency: 212ms', `opening "${name}"`]
      : ['C:\\YVES> exit', 'closing room...', 'rebooting...', '[##########] 100%', 'returning to the ring']
    const w = layer('tx--term', `<div class="tx-term"><pre class="tx-term__out"><span class="tx-term__txt"></span><span class="tx-term__caret">█</span></pre></div>`)
    const term = w.querySelector('.tx-term')
    const out = w.querySelector('.tx-term__txt')
    const typed = { n: 0 }
    const full = lines.join('\n')
    // typed out letter by letter, caret riding the end
    const render = () => {
      out.textContent = full.slice(0, Math.round(typed.n))
    }
    return gsap.timeline({ onComplete: () => w.remove() })
      // switch on: a bright line, opening into the screen
      .fromTo(term, { scaleY: 0.004, scaleX: 0.3, filter: 'brightness(3)' }, { scaleX: 1, duration: 0.3, ease: 'power2.out' })
      .to(term, { scaleY: 1, filter: 'brightness(1)', duration: 0.45, ease: 'power3.inOut' })
      .to(typed, { n: full.length, duration: 1.3, ease: 'none', onUpdate: render })
      .add(swap, '+=0.25')
      // switch off: down to a line, then a dot
      .to(term, { scaleY: 0.004, filter: 'brightness(3)', duration: 0.4, ease: 'power3.in' }, '+=0.15')
      .to(term, { scaleX: 0, duration: 0.25, ease: 'power2.in' })
  },

  nail(swap, { into }) {
    // a can sweeps back and forth until the screen is solid red, then a cloth wipes it off
    const w = layer('tx--spray', '<canvas></canvas>')
    const c = w.querySelector('canvas')
    const S = 0.5
    const W = (c.width = Math.round(innerWidth * S))
    const H = (c.height = Math.round(innerHeight * S))
    const g = c.getContext('2d')
    const red = css('--nail-a') || '#d7261e'
    const ROWS = 5
    const R = (H / ROWS) * 1.3 // spray radius: each pass overlaps well into the next
    // the can's path: left to right, down a row, right to left...
    const at = t => {
      const row = Math.min(ROWS - 1, Math.floor(t * ROWS))
      const f = t * ROWS - row
      const x = (row % 2 ? 1 - f : f) * (W + R * 2) - R
      return [x, (row + 0.5) * (H / ROWS) + Math.sin(f * Math.PI * 2) * R * 0.15]
    }
    const burst = (x, y) => {
      // a soft core and a speckled halo of fine dots
      const grd = g.createRadialGradient(x, y, 0, x, y, R)
      grd.addColorStop(0, red)
      grd.addColorStop(0.4, red)
      grd.addColorStop(0.75, 'rgb(215 38 30 / 0)')
      g.globalAlpha = 0.5
      g.fillStyle = grd
      g.fillRect(x - R, y - R, R * 2, R * 2)
      g.globalAlpha = 0.8
      g.fillStyle = red
      for (let i = 0; i < 140; i++) {
        const a = Math.random() * Math.PI * 2
        const d = R * (0.3 + Math.pow(Math.random(), 0.7) * 1.05)
        const s = Math.random() * 1.6 + 0.4
        g.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, s, s)
      }
      g.globalAlpha = 1
    }
    const can = { p: 0, done: 0, fill: 0 }
    const spray = () => {
      // fill in every step along the path since the last frame, so fast frames leave no gaps
      const step = R * 0.18
      const len = ROWS * (W + R * 2)
      let t = can.done
      while (t < can.p) {
        const [x, y] = at(t)
        burst(x, y)
        t += step / len
      }
      can.done = t
      // the last layer settles into solid paint
      if (can.fill > 0) {
        g.globalAlpha = can.fill * 0.25
        g.fillStyle = red
        g.fillRect(0, 0, W, H)
        g.globalAlpha = 1
      }
    }
    // the wipe: a cloth dragged across the top half, then back along the bottom half,
    // each swipe a shallow arc, soft at the edges where the cloth lifts
    const dir = into ? 1 : -1
    const SW = [{ y: 0.27, arc: -0.06 }, { y: 0.75, arc: 0.06 }]
    const swipeAt = (k, f) => {
      const s = SW[k]
      // the second swipe comes back the other way
      const u = (dir > 0) === (k === 0) ? f : 1 - f
      return [u * (W * 1.3) - W * 0.15, (s.y + s.arc * Math.sin(u * Math.PI)) * H]
    }
    const cloth = { p: 0, done: 0 }
    const rub = () => {
      g.save()
      g.globalCompositeOperation = 'destination-out'
      g.lineCap = 'round'
      g.lineWidth = H * 0.62
      g.shadowColor = '#000'
      g.shadowBlur = H * 0.08
      g.globalAlpha = 0.6
      const n = SW.length
      let t = cloth.done
      while (t < cloth.p) {
        const k = Math.min(n - 1, Math.floor(t * n))
        const f = t * n - k
        const t2 = Math.min(cloth.p, t + 0.012)
        const k2 = Math.min(n - 1, Math.floor(t2 * n))
        const f2 = k2 === k ? t2 * n - k : 1
        const [x1, y1] = swipeAt(k, f)
        const [x2, y2] = swipeAt(k, f2)
        g.beginPath()
        g.moveTo(x1, y1)
        g.lineTo(x2, y2)
        g.stroke()
        t = k2 === k ? t2 : (k + 1) / n
      }
      cloth.done = t
      g.restore()
    }
    return gsap.timeline({ onComplete: () => w.remove() })
      .to(can, { p: 1, duration: 1.1, ease: 'power1.inOut', onUpdate: spray })
      // the paint builds up behind the passes so nothing shows through by the end
      .to(can, { fill: 1, duration: 0.5, onUpdate: spray }, 0.65)
      .add(() => {
        g.globalAlpha = 1
        g.fillStyle = red
        g.fillRect(0, 0, W, H)
      })
      .add(swap, '+=0.15')
      .to(cloth, { p: 1, duration: 1.15, ease: 'sine.inOut', onUpdate: rub }, '+=0.1')
      // whatever the cloth smeared is gone as it lifts away
      .to(c, { opacity: 0, duration: 0.35, ease: 'power1.out' }, '-=0.25')
  },
}

/** Play the transition for `theme` (an era id). Returns the timeline, or null if there is none. */
export function playTransition(theme, swap, opts) {
  const fn = THEMES[theme]
  return fn ? fn(swap, opts) : null
}

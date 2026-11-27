import { gsap } from '../lib/smooth.js'
import { byId } from '../data/eras.js'

/*
 * One transition per era, used both ways: going into a room, and coming back out of it to the ring.
 * Each one covers the screen in that era's language, calls swap() while the screen is covered,
 * then uncovers. Everything is built fresh for the move and removed after.
 *   Loop       water rises with goldfish, then drains away
 *   I Did      halftone dots swell out from where you clicked, then shrink away
 *   Soft Error error windows pile up until one fills the screen, then they all close
 *   Nail       a dark pane sweeps across behind a line of light, like the mirror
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
    const fish = (k, size) => `<img class="tx-fish tx-fish--${k}" style="--w:${size}" src="${BASE}img/goldfish.png" alt="">`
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
    // a crack running top to bottom near the middle, jagged
    const pts = Array.from({ length: 11 }, (_, i) => [50 + (i === 0 || i === 10 ? 0 : (Math.random() - 0.5) * 14), i * 10])
    const crack = pts.map(([x, y]) => `${x}% ${y}%`).join(', ')
    const half = (k, edge) => `<div class="tx-glass tx-glass--${k}" style="clip-path: polygon(${edge} 0%, ${crack}, ${edge} 100%)"><i class="tx-sheen"></i></div>`
    const w = layer('tx--mirror', `${half('l', '0%')}${half('r', '100%')}<svg class="tx-crack" viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${pts.map(p => p.join(',')).join(' ')}"/></svg>`)
    const line = layer('tx--lineholder', '<i class="tx-line"></i>').firstElementChild
    // into Nail the pane slides in from the right, back out it comes from the left
    const a = into ? ['inset(0% 0% 0% 100%)', 'inset(0% 0% 0% 0%)'] : ['inset(0% 100% 0% 0%)', 'inset(0% 0% 0% 0%)']
    const l = into ? ['100%', '0%'] : ['0%', '100%']
    return gsap.timeline({ onComplete: () => (w.remove(), line.parentElement.remove()) })
      .set(line, { left: l[0], autoAlpha: 1 })
      .fromTo(w, { clipPath: a[0] }, { clipPath: a[1], duration: 1.15, ease: 'power3.inOut' })
      .to(line, { left: l[1], duration: 1.15, ease: 'power3.inOut' }, 0)
      .to(line, { autoAlpha: 0, duration: 0.3 }, 1)
      // light slides across the glass while it holds
      .fromTo(w.querySelectorAll('.tx-sheen'), { xPercent: into ? 120 : -120 }, { xPercent: into ? -120 : 120, duration: 1.2, ease: 'sine.inOut' }, 0.4)
      .add(swap, 1.2)
      // then it cracks down the middle, and the two halves fall away to show the room
      .fromTo(w.querySelector('.tx-crack'), { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.35, ease: 'power2.in' }, 1.35)
      .to(w.querySelector('.tx-glass--l'), { xPercent: -14, yPercent: 8, rotation: -5, autoAlpha: 0, duration: 1.1, ease: 'power2.in' }, 1.75)
      .to(w.querySelector('.tx-glass--r'), { xPercent: 14, yPercent: 10, rotation: 4, autoAlpha: 0, duration: 1.1, ease: 'power2.in' }, 1.78)
      .to(w.querySelector('.tx-crack'), { autoAlpha: 0, duration: 0.3 }, 1.8)
  }
}

/** Play the transition for `theme` (an era id). Returns the timeline, or null if there is none. */
export function playTransition(theme, swap, opts) {
  const fn = THEMES[theme]
  return fn ? fn(swap, opts) : null
}

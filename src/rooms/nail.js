import { gsap, ScrollTrigger, createSmooth } from '../lib/smooth.js'
import { byId } from '../data/eras.js'
import { picture, imageUrl } from '../lib/picture.js'
import { setProgress } from '../ui/hud.js'
import '../styles/nail.css'

const era = byId.nail

// photos revealed by the mirror line, one track each; `from` is the side the mirror line enters from
const PANES = [
  { img: 'Nail2', n: '01', word: 'It', from: 'right' },
  { img: 'Nail5', n: '02', word: 'Halo', from: 'left' },
  { img: 'Nail4', n: '03', word: 'Nail', feat: 'feat. Lolo Zouaï', from: 'right' },
  { img: 'Nail1', n: '04', word: 'Break It', feat: 'feat. Lexie Liu', from: 'left' }
]

/*
 * Room 4 · Nail (2026). One dark mirror, one continuous scroll, no cuts.
 * A flashlight finds the tagged wall. Then a mirror line sweeps back and forth, each pass turning
 * the glass into the next photo and the next track. On Break It the glass cracks from one impact,
 * the shards fall away onto the last photo (Birth), and a final pass opens the next room.
 */
export function createNail() {
  const el = document.createElement('section')
  el.id = 'room-nail'
  el.className = 'nail'
  el.setAttribute('aria-label', 'Nail, 2026')

  let smooth, ctx, scroller, stage, wander
  const light = { x: innerWidth / 2, y: innerHeight / 2, moved: 0 }

  const trackText = (n, word, feat = '') => `
    <p class="nl-track${word.length > 5 ? ' is-long' : ''}">
      <span class="nl-track__n label">${n}</span>
      <span class="nl-track__word">${word}</span>
      ${feat ? `<span class="nl-track__feat">${feat}</span>` : ''}
    </p>`

  function mount() {
    el.innerHTML = `
      <div class="nail__scroller">
        <div class="nail__content">
          <section class="nl-mirror" aria-label="Nail">
            <div class="nl-stage">

              <div class="nl-void">
                ${picture('Nail6', { sizes: '100vw', className: 'nl-pane__photo', loading: 'eager' })}
                <p class="nl-birth"><span class="label">05</span><span class="nl-birth__word">Birth</span></p>
              </div>

              <div class="nl-pane nl-pane--wall">
                ${picture('Nail3', { sizes: '100vw', className: 'nl-pane__photo', loading: 'eager' })}
                <div class="nl-shade" aria-hidden="true"></div>
                <h1 class="nl-title">Nail</h1>
                <p class="nl-meta label">${era.type} · 17 · 04 · 2026</p>
              </div>

              ${PANES.map(
                (p, i) => `
                <div class="nl-pane nl-pane--glass nl-pane--from-${p.from}" data-i="${i}">
                  ${picture(p.img, { sizes: '100vw', className: 'nl-pane__photo', loading: 'eager' })}
                  ${trackText(p.n, p.word, p.feat)}
                </div>`
              ).join('')}

              <div class="nl-shards" aria-hidden="true"></div>
              <svg class="nl-cracks" preserveAspectRatio="none" aria-hidden="true"></svg>
              <i class="nl-impact" aria-hidden="true"></i>

              <div class="nl-pane nl-pane--door nl-pane--from-right">
                <a class="nl-door" href="#ring" data-go="ring" data-cursor="enter">
                  <span class="label">that's every room, for now</span>
                  <span class="nl-door__word">Back to<br>the ring ↺</span>
                </a>
                <a class="btn btn--dot nl-door__ring" href="#loop" data-go="loop">start again · Loop →</a>
              </div>

              ${['wall', 0, 1, 2, 3, 'door'].map(k => `<i class="nl-line" data-k="${k}" aria-hidden="true"></i>`).join('')}
              <p class="nl-hint label" aria-hidden="true">move the light · scroll</p>
            </div>
          </section>
        </div>
      </div>
    `
    scroller = el.querySelector('.nail__scroller')
    stage = el.querySelector('.nl-stage')

    const aim = e => {
      light.x = e.clientX
      light.y = e.clientY
      light.moved = performance.now()
    }
    stage.addEventListener('pointermove', aim)
    stage.addEventListener('pointerdown', aim)
  }

  // the light wanders on its own when nobody steers it
  function tick(t) {
    if (performance.now() - light.moved > 2500) {
      light.x += (innerWidth * (0.5 + 0.28 * Math.sin(t * 0.5)) - light.x) * 0.03
      light.y += (innerHeight * (0.42 + 0.18 * Math.cos(t * 0.7)) - light.y) * 0.03
    }
    stage.style.setProperty('--x', `${light.x}px`)
    stage.style.setProperty('--y', `${light.y}px`)
  }

  /*
   * Broken glass from one impact: jagged rays run outward, jagged ring cracks join them,
   * short branches split off, and the shards are cut along exactly those same jagged lines.
   * Everything is percent-based, so a resize stretches the pattern instead of breaking it.
   */
  function buildShards() {
    const box = el.querySelector('.nl-shards')
    const svg = el.querySelector('.nl-cracks')
    const W = innerWidth
    const H = innerHeight
    // hit off to the side, on the wall, not on her face
    const ix = W * (W < 700 ? 0.62 : 0.74)
    const iy = H * (W < 700 ? 0.62 : 0.58)
    const M = Math.hypot(W, H)
    let seed = 23
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const jit = (n = 1) => (rnd() * 2 - 1) * n

    // rays: polylines sampled at growing radii, wandering a little sideways
    const N = 14
    const RADII = [0, 0.02, 0.045, 0.07, 0.1, 0.14, 0.19, 0.25, 0.32, 0.4, 0.5, 0.62, 0.78, 1].map(r => r * M)
    const RINGS = [2, 5, 8, 11, 13] // indices into RADII where ring cracks run (13 = beyond the screen)
    const base = Array.from({ length: N }, (_, k) => ((k + 0.6 * rnd()) / N) * Math.PI * 2)
    const rays = base.map(a0 => {
      let a = a0
      return RADII.map((r, t) => {
        if (t === 0) return [ix, iy]
        a += jit(0.07)
        const rr = r * (1 + jit(0.12))
        return [ix + Math.cos(a) * rr, iy + Math.sin(a) * rr]
      })
    })
    // ring crack between ray k and k+1 at RADII index t: a few jagged points along the arc
    const arcs = {}
    const arc = (t, k) => {
      const key = `${t}:${k}`
      if (arcs[key]) return arcs[key]
      const A = rays[k][t]
      const B = rays[(k + 1) % N][t]
      const steps = 3 + (t > 6 ? 2 : 0)
      const pts = [A]
      const aA = Math.atan2(A[1] - iy, A[0] - ix)
      let aB = Math.atan2(B[1] - iy, B[0] - ix)
      if (aB < aA) aB += Math.PI * 2
      const rA = Math.hypot(A[0] - ix, A[1] - iy)
      const rB = Math.hypot(B[0] - ix, B[1] - iy)
      for (let i = 1; i < steps; i++) {
        const f = i / steps
        const ang = aA + (aB - aA) * f + jit(0.02)
        const rr = (rA + (rB - rA) * f) * (1 + jit(0.06))
        pts.push([ix + Math.cos(ang) * rr, iy + Math.sin(ang) * rr])
      }
      pts.push(B)
      return (arcs[key] = pts)
    }

    // shards: between consecutive ring cracks and consecutive rays
    const src = imageUrl('Nail1', W > 1300 ? 2048 : 1280)
    const pc = p => `${((p[0] / W) * 100).toFixed(2)}% ${((p[1] / H) * 100).toFixed(2)}%`
    const bounds = [0, ...RINGS]
    let html = ''
    for (let j = 1; j < bounds.length; j++) {
      const t0 = bounds[j - 1]
      const t1 = bounds[j]
      for (let k = 0; k < N; k++) {
        const k2 = (k + 1) % N
        const out = rays[k].slice(t0, t1 + 1)
        const outer = arc(t1, k).slice(1)
        const back = rays[k2].slice(t0, t1).reverse()
        const inner = t0 ? arc(t0, k).slice(1, -1).reverse() : []
        const poly = [...out, ...outer, ...back, ...inner]
        const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length
        const cy = poly.reduce((s, p) => s + p[1], 0) / poly.length
        const len = Math.hypot(cx - ix, cy - iy) || 1
        // each piece catches the light a little differently once it's loose
        html += `<i class="nl-shard" data-m="${((cx - ix) / len).toFixed(3)},${((cy - iy) / len).toFixed(3)},${j - 1},${jit().toFixed(2)},${(0.88 + rnd() * 0.3).toFixed(2)}"
          style="clip-path:polygon(${poly.map(pc).join(',')});transform-origin:${pc([cx, cy])};background-image:url(${src})"></i>`
      }
    }
    box.innerHTML = html

    // crack drawing: every crack is a filled sliver that tapers to a sharp point (ends: 'tip' = thins
    // toward the end, 'both' = thins at both ends), with a darker, slightly wider sliver under it
    const sliver = (pts, w, ends = 'tip') => {
      const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]))
      const L = seg.reduce((a, b) => a + b, 0) || 1
      let acc = 0
      const left = []
      const right = []
      pts.forEach((p, i) => {
        if (i) acc += seg[i - 1]
        const f = acc / L
        const width = w * (ends === 'tip' ? Math.pow(1 - f, 0.9) : Math.pow(Math.sin(Math.PI * f), 0.7)) * (0.75 + rnd() * 0.5)
        const a = pts[Math.max(0, i - 1)]
        const c = pts[Math.min(pts.length - 1, i + 1)]
        const dx = c[0] - a[0]
        const dy = c[1] - a[1]
        const n = Math.hypot(dx, dy) || 1
        const ox = (-dy / n) * width * 0.5
        const oy = (dx / n) * width * 0.5
        left.push([p[0] + ox, p[1] + oy])
        right.push([p[0] - ox, p[1] - oy])
      })
      return `M${[...left, ...right.reverse()].map(p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L')}Z`
    }
    const cracks = []
    // not every crack runs all the way out
    rays.forEach(r => cracks.push({ pts: r.slice(0, 7 + Math.floor(rnd() * 7)), w: 3.2 + rnd() * 1.6, ends: 'tip' }))
    RINGS.slice(0, -1).forEach((t, ri) => base.forEach((_, k) => {
      if (rnd() < [0.05, 0.2, 0.45, 0.6][ri]) return
      cracks.push({ pts: arc(t, k), w: 2.4 - ri * 0.35, ends: 'both' })
    }))
    rays.forEach(r => {
      for (let t = 3; t < 11; t++) {
        if (rnd() > 0.35) continue
        const [x, y] = r[t]
        const a = Math.atan2(y - iy, x - ix) + (rnd() < 0.5 ? -1 : 1) * (0.4 + rnd() * 0.5)
        const l = RADII[t] * (0.1 + rnd() * 0.15)
        const m = [x + Math.cos(a) * l * 0.5 + jit(4), y + Math.sin(a) * l * 0.5 + jit(4)]
        cracks.push({ pts: [[x, y], m, [x + Math.cos(a) * l, y + Math.sin(a) * l]], w: 1.8, ends: 'tip' })
      }
    })
    // a dense little web right at the impact
    for (let i = 0; i < 26; i++) {
      const a = rnd() * Math.PI * 2
      const l = M * (0.008 + rnd() * 0.03)
      cracks.push({ pts: [[ix + jit(2), iy + jit(2)], [ix + Math.cos(a) * l * 0.6 + jit(3), iy + Math.sin(a) * l * 0.6 + jit(3)], [ix + Math.cos(a) * l, iy + Math.sin(a) * l]], w: 2, ends: 'tip' })
    }
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`)
    svg.innerHTML = `<g class="sh">${cracks.map(c => `<path d="${sliver(c.pts, c.w + 1.6, c.ends)}"/>`).join('')}</g>
      <g class="hl">${cracks.map(c => `<path d="${sliver(c.pts, c.w, c.ends)}"/>`).join('')}</g>`
    svg.style.setProperty('--cx', `${(ix / W) * 100}%`)
    svg.style.setProperty('--cy', `${(iy / H) * 100}%`)
    const dot = el.querySelector('.nl-impact')
    dot.style.left = `${(ix / W) * 100}%`
    dot.style.top = `${(iy / H) * 100}%`
  }

  function enter() {
    scroller.scrollTop = 0
    buildShards()
    smooth = createSmooth({ wrapper: scroller, content: scroller.firstElementChild })
    ScrollTrigger.defaults({ scroller })
    wander = t => tick(t)
    gsap.ticker.add(wander)

    ctx = gsap.context(() => {
      const q = gsap.utils.selector(el)
      const line = k => q(`.nl-line[data-k="${k}"]`)[0]

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: q('.nl-mirror')[0], start: 'top top', end: 'bottom bottom', scrub: 0.7, pin: stage, onUpdate: s => setProgress(s.progress) }
      })

      // a mirror pass: the line crosses the screen, the pane behind it turns into the next image
      const sweep = (pane, ln, from, at) => {
        const [a, b] = from === 'right' ? ['100%', '0%'] : ['0%', '100%']
        tl.fromTo(pane, { '--m': '100%' }, { '--m': '0%', duration: 1, ease: 'power1.inOut' }, at)
          .fromTo(ln, { left: a }, { left: b, duration: 1, ease: 'power1.inOut' }, at)
          .fromTo(ln, { opacity: 0 }, { opacity: 1, duration: 0.04, immediateRender: false }, at)
          .to(ln, { opacity: 0, duration: 0.04 }, at + 0.96)
        const word = pane.querySelector('.nl-track__word')
        if (word) tl.fromTo(word, { xPercent: from === 'right' ? 18 : -18 }, { xPercent: 0, duration: 1, ease: 'power2.out' }, at)
      }

      // 0. the flashlight widens until the wall is lit
      tl.fromTo(stage, { '--r': '15vmax' }, { '--r': '150vmax', duration: 1, ease: 'power2.in' }, 0)
        .to(q('.nl-hint, .nl-meta'), { opacity: 0, duration: 0.2 }, 0)
        .to(q('.nl-title'), { opacity: 0, scale: 0.92, duration: 0.3 }, 1)

      // 1–4. four mirror passes: It, Halo, Nail, Break It
      const glass = q('.nl-pane--glass')
      glass.forEach((pane, i) => {
        const at = 1.2 + i * 1.3
        // the previous track name leaves as the mirror line arrives, so names never overlap
        if (i) tl.to(glass[i - 1].querySelector('.nl-track'), { opacity: 0, duration: 0.25 }, at)
        sweep(pane, line(i), PANES[i].from, at)
      })

      // 5. Break It: one hit. The glass jolts, a crushed spot blooms, cracks race outward and hold,
      // then the loose pieces drop out from the middle onto Birth
      const t4 = 1.2 + 4 * 1.3 + 0.3
      const last = q('.nl-pane--glass[data-i="3"]')[0]
      tl.to(last.querySelector('.nl-track'), { opacity: 0, duration: 0.15 }, t4 + 0.25)
        .fromTo(last, { x: 0 }, { keyframes: { x: [0, -7, 5, -3, 1, 0] }, duration: 0.12 }, t4)
        .fromTo(q('.nl-impact'), { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, duration: 0.06, immediateRender: false }, t4)
        // the cracks race outward from the hit
        .fromTo(q('.nl-cracks'), { '--cr': '-4vmax', opacity: 1 }, { '--cr': '160vmax', duration: 0.3, ease: 'power2.out', immediateRender: false }, t4 + 0.01)
      // the glass is now in pieces: swap the pane for shards, each nudged and lit a little differently
      const shards = q('.nl-shard')
      tl.set(q('.nl-shards'), { opacity: 1 }, t4 + 0.3)
        .set(q('.nl-pane--glass, .nl-pane--wall'), { opacity: 0 }, t4 + 0.3)
      shards.forEach(sh => {
        const [dx, dy, ring, spin, lit] = sh.dataset.m.split(',').map(Number)
        tl.fromTo(sh, { x: 0, y: 0, filter: 'brightness(1)' }, { x: dx * (3 - ring * 0.4), y: dy * (3 - ring * 0.4), filter: `brightness(${lit})`, duration: 0.05 }, t4 + 0.3)
        // inner pieces fall first; gravity pulls everything down
        const start = t4 + 0.85 + ring * 0.16 + Math.abs(spin) * 0.1
        tl.to(sh, { x: `+=${dx * innerWidth * 0.06}`, y: innerHeight * (1.25 + Math.abs(spin) * 0.35), rotation: spin * 40, duration: 0.55, ease: 'power2.in' }, start)
      })
      tl.to(q('.nl-cracks, .nl-impact'), { opacity: 0, duration: 0.12 }, t4 + 0.85)

      const t5 = t4 + 2
      // nothing of the glass is left once Birth is written
      tl.set(q('.nl-shards'), { opacity: 0 }, t5)
        .fromTo(q('.nl-void .nl-pane__photo'), { scale: 1.08 }, { scale: 1, duration: 1.6, ease: 'power1.out' }, t4 + 0.5)
        .fromTo(q('.nl-birth'), { opacity: 0 }, { opacity: 1, duration: 0.01 }, t4 + 1.2)
        .fromTo(q('.nl-birth__word'), { clipPath: 'inset(-20% 100% -20% 0)' }, { clipPath: 'inset(-20% 0% -20% 0)', duration: 0.5 }, t4 + 1.2)

      // 6. one last pass of the mirror opens the next room
      sweep(q('.nl-pane--door')[0], line('door'), 'right', t5 + 0.6)
      tl.to({}, { duration: 0.4 })
    }, el)

    document.fonts.ready.then(() => ScrollTrigger.refresh())
  }

  function leave() {
    gsap.ticker.remove(wander)
    ctx?.revert()
    smooth?.destroy()
    ScrollTrigger.defaults({ scroller: window })
  }

  return { id: 'nail', el, mount, enter, leave }
}

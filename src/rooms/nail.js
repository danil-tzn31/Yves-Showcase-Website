import { gsap, ScrollTrigger, createSmooth } from '../lib/smooth.js'
import { byId } from '../data/eras.js'
import { picture, imageUrl } from '../lib/picture.js'
import { setProgress } from '../ui/hud.js'
import '../styles/nail.css'

const era = byId.nail

// pasted up along the wall, in order
const POSTERS = [
  { img: 'Nail2', n: '01', word: 'It', v: 'bleed' },
  { img: 'Nail5', n: '02', word: 'Halo', v: 'red' },
  { img: 'Nail3', n: '03', word: 'Nail', feat: 'feat. Lolo Zouaï', v: 'bw' }
]
const BREAK = { img: 'Nail1', n: '04', word: 'Break It', feat: 'feat. Lexie Liu', v: 'cream' }
const BIRTH = { img: 'Nail6', n: '05', word: 'Birth', v: 'black' }

// how long the camera stops on Break It while the poster is torn down (timeline units, 1 = one screen of travel)
const HOLD = 1.6

/*
 * Room 4 · Nail (2026). One long graffiti wall, walked sideways. Every photo is a poster pasted on it,
 * every title is sprayed over its poster, and your cursor is a spray can. On Break It the camera stops,
 * the poster's paste gives way and it falls off the wall, showing Birth pasted underneath. The wall ends on the way back.
 */
export function createNail() {
  const el = document.createElement('section')
  el.id = 'room-nail'
  el.className = 'nail'
  el.setAttribute('aria-label', 'Nail, 2026')

  let smooth, ctx, scroller, stage, track, can, paint, onResize
  const spray = { last: null }

  const tag = (word, cls = '') => `<p class="nl-tag ${cls}"><span class="nl-tag__w">${word}</span></p>`
  const sticker = (text, kind, style = '') => `<span class="nl-sticker nl-sticker--${kind}" style="${style}">${text}</span>`
  const poster = (p, cls = '') => `
    <div class="nl-poster__paper v-${p.v} ${cls}">
      ${picture(p.img, { sizes: '60vw', className: 'nl-poster__photo', loading: 'eager' })}
      ${p.n ? `<span class="nl-poster__num">${p.n}</span>` : ''}
      <span class="nl-poster__info">${p.word || 'Nail'} · 4th EP · 17.04.2026</span>
    </div>
    ${tag(p.word, 'nl-tag--poster')}
    ${p.feat ? sticker(p.feat, 'feat') : ''}`

  function mount() {
    el.innerHTML = `
      <div class="nail__scroller">
        <div class="nail__content">
          <section class="nl-run" aria-label="Nail">
            <div class="nl-stage">
              <div class="nl-wall">
                <div class="nl-wall__track">
                  <div class="nl-paste" aria-hidden="true"></div>
                  <canvas class="nl-can" aria-hidden="true"></canvas>
                  <div class="nl-walltags" aria-hidden="true"></div>

                  <header class="nl-open">
                    <h1 class="nl-open__title">${tag('Nail', 'nl-tag--title')}</h1>
                    <figure class="nl-poster nl-poster--hero">${poster({ img: 'Nail4', n: '', word: '', v: 'bleed' })}</figure>
                    ${sticker(`${era.type} · 17 · 04 · 2026`, 'black', 'left:6%;top:14%;rotate:-3deg')}
                    ${sticker('Yves', 'red', 'left:40%;top:78%;rotate:-8deg')}
                  </header>

                  ${POSTERS.map((p, i) => `<figure class="nl-poster nl-poster--track" data-i="${i}">${poster(p)}</figure>`).join('')}

                  <figure class="nl-poster nl-poster--track nl-poster--cream nl-poster--break" data-i="3">
                    <div class="nl-poster nl-birth">${poster(BIRTH)}</div>
                    <div class="nl-drop">${poster(BREAK)}${sticker('17 · 04', 'black', 'left:30%;bottom:-2%;rotate:-6deg')}</div>
                  </figure>

                  <footer class="nl-end">
                    <div class="nl-flyer">
                      <p class="nl-flyer__head">That's every room</p>
                      <p class="nl-flyer__sub">for now · more soon</p>
                      <nav class="nl-flyer__tabs" aria-label="Where next">
                        <a class="nl-flyer__tab" href="#ring" data-go="ring" data-cursor="enter">Back to the ring ↺</a>
                        <a class="nl-flyer__tab" href="#loop" data-go="loop">Start again · Loop →</a>
                      </nav>
                    </div>
                  </footer>

                  ${sticker('4th EP', 'white', 'left:31%;top:84%;rotate:5deg')}
                </div>
              </div>
              <p class="nl-hint label" aria-hidden="true">move to spray · scroll</p>
            </div>
          </section>
        </div>
      </div>
    `
    scroller = el.querySelector('.nail__scroller')
    stage = el.querySelector('.nl-stage')
    track = el.querySelector('.nl-wall__track')
    can = el.querySelector('.nl-can')
    paint = can.getContext('2d')
    wear()

    stage.addEventListener('pointermove', e => {
      if (e.target.closest('a')) return (spray.last = null)
      sprayAt(e.clientX, e.clientY)
    })
    stage.addEventListener('pointerleave', () => (spray.last = null))
  }

  // the wall's length is set by its real contents (opening, posters, end), never by the decoration on it
  const wallWidth = () => {
    const end = track.querySelector('.nl-end')
    return end.offsetLeft + end.offsetWidth
  }

  /* ---------- wear: how each poster was folded, pasted and torn ---------- */
  // folds: where it was folded to carry (v = vertical line at x, h = horizontal at y), tears: small rips [side 0-3 = top/right/bottom/left, position along it]
  const WEAR = {
    bleed: { folds: [['v', 0.5]], tears: [[2, 0.72], [1, 0.18]] },
    red: { folds: [['v', 0.5], ['h', 0.5]], tears: [[3, 0.8], [0, 0.4]] },
    bw: { folds: [['h', 1 / 3], ['h', 2 / 3]], tears: [[1, 0.6], [2, 0.25], [0, 0.85]] },
    cream: { folds: [['h', 0.5]], tears: [[0, 0.2], [3, 0.45]] },
    black: { folds: [['v', 0.5], ['h', 1 / 3], ['h', 2 / 3]], tears: [[2, 0.5], [1, 0.82]] }
  }
  function wear() {
    el.querySelectorAll('.nl-poster__paper').forEach((paper, k) => {
      const v = [...paper.classList].find(c => c.startsWith('v-'))?.slice(2)
      const cfg = WEAR[v]
      if (!cfg) return
      // the hero is the same print as It but went up on its own; posters copied for the rip share a seed
      const hero = paper.closest('.nl-poster--hero')
      let seed = (v.length * 97 + (hero ? 13 : 0)) % 2147483646 + 1
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
      const f = n => n.toFixed(2)
      let svg = ''

      // folds: a soft band of shade then light where the paper was creased, no hard line
      const gid = `nlf${k}${hero ? 'h' : ''}`
      svg += `<defs>${['v', 'h'].map(dir => `<linearGradient id="${gid}${dir}" x1="0" y1="0" x2="${dir === 'v' ? 1 : 0}" y2="${dir === 'v' ? 0 : 1}">` +
        '<stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="0.42" stop-color="#000" stop-opacity="0.09"/>' +
        '<stop offset="0.52" stop-color="#fff" stop-opacity="0.07"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>').join('')}</defs>`
      cfg.folds.forEach(([dir, at]) => {
        const c = at * 100 + (rnd() - 0.5) * 0.6
        svg += dir === 'v'
          ? `<rect x="${f(c - 1.6)}" y="0" width="3.2" height="100" fill="url(#${gid}v)"/>`
          : `<rect x="0" y="${f(c - 1.2)}" width="100" height="2.4" fill="url(#${gid}h)"/>`
      })

      // brush wrinkles: short ripples pushed in from the edges when the paste was brushed out
      for (let i = 0; i < 6; i++) {
        const side = Math.floor(rnd() * 4)
        const t = 10 + rnd() * 80
        const len = 6 + rnd() * 10
        const [x0, y0, dx, dy] = [[t, 0, 0, 1], [100, t, -1, 0], [t, 100, 0, -1], [0, t, 1, 0]][side]
        const skew = (rnd() - 0.5) * 0.6
        const p0 = [x0, y0]
        const p1 = [x0 + dx * len * 0.5 + dy * skew * len * 0.4 + (rnd() - 0.5) * 2, y0 + dy * len * 0.5 + dx * skew * len * 0.4 + (rnd() - 0.5) * 2]
        const p2 = [x0 + dx * len + dy * skew * len, y0 + dy * len + dx * skew * len]
        const d = o => `M${f(p0[0] + o)} ${f(p0[1] + o)} Q${f(p1[0] + o)} ${f(p1[1] + o)} ${f(p2[0] + o)} ${f(p2[1] + o)}`
        svg += `<path class="wr-lo" d="${d(0.3)}" stroke-width="1.2"/><path class="wr-hi" d="${d(-0.15)}" stroke-width="1"/>`
      }

      // the outline stays a rectangle; a few small pieces have been ripped out of the edges
      // sides: 0 top, 1 right, 2 bottom, 3 left. each bite = [side, where along it, length, depth] in %
      const bites = (hero ? [[0, 0.3], [2, 0.75]] : cfg.tears).map(([side, at]) => [side, at * 100, 7 + rnd() * 9, 2 + rnd() * 3])
      const pts = []
      const rims = []
      const corner = [[0, 0], [100, 0], [100, 100], [0, 100]]
      for (let side = 0; side < 4; side++) {
        const [sx, sy] = corner[side]
        const [ex, ey] = corner[(side + 1) % 4]
        const dx = (ex - sx) / 100
        const dy = (ey - sy) / 100
        // inward normal for this side
        const [nx, ny] = [[0, 1], [-1, 0], [0, -1], [1, 0]][side]
        pts.push([sx, sy])
        bites.filter(bt => bt[0] === side).sort((p, q) => p[1] - q[1]).forEach(([, at, len, depth]) => {
          const t0 = Math.max(4, at - len / 2)
          const t1 = Math.min(96, at + len / 2)
          const N = 22
          const rim = []
          let drift = 0
          for (let i = 0; i <= N; i++) {
            const u = i / N
            // uneven bite: deeper on one side, wandering edge with fibre roughness
            drift = drift * 0.7 + (rnd() - 0.5) * 0.5
            const shape = Math.pow(Math.sin(u * Math.PI), 0.6) * (0.75 + 0.5 * u)
            const d = i && i < N ? Math.max(0.3, depth * shape + drift + (rnd() - 0.5) * 0.35) : 0
            const t = t0 + (t1 - t0) * u + (i && i < N ? (rnd() - 0.5) * 0.4 : 0)
            const pt = [sx + dx * t + nx * d, sy + dy * t + ny * d]
            pts.push(pt)
            rim.push(pt)
          }
          rims.push(rim)
        })
      }
      paper.style.clipPath = `polygon(${pts.map(([x, y]) => `${f(x)}% ${f(y)}%`).join(',')})`
      // the torn paper shows its white core along each rip
      rims.forEach(rim => {
        const d = 'M' + rim.map(([x, y]) => `${f(x)} ${f(y)}`).join(' L')
        svg += `<path class="rim" d="${d}" stroke-width="3.5" stroke-linejoin="round"/><path class="rim" d="${d}" stroke-width="7" stroke-linejoin="round" opacity="0.3"/>`
      })

      paper.querySelector('.nl-wear')?.remove()
      paper.insertAdjacentHTML('beforeend', `<svg class="nl-wear" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${svg}</svg>`)
    })
  }

  /* ---------- the spray can ---------- */
  // the canvas covers the whole wall at half resolution, so paint stays where you put it as the wall moves
  const S = 0.5
  function sizeCan() {
    can.width = Math.round(wallWidth() * S)
    can.height = Math.round(innerHeight * S)
    can.style.width = `${wallWidth()}px`
    spray.last = null
  }
  // a burst of fine paint: a dense core and a speckled halo, filled in along the path of the hand
  function sprayAt(cx, cy) {
    const x = (cx - gsap.getProperty(track, 'x')) * S
    const y = cy * S
    const r = Math.max(18, innerWidth * 0.024) * S
    const from = spray.last ?? [x, y]
    const steps = Math.min(12, Math.max(1, Math.ceil(Math.hypot(x - from[0], y - from[1]) / (r * 0.35))))
    paint.fillStyle = '#d7261e'
    for (let s = 1; s <= steps; s++) {
      const px = from[0] + ((x - from[0]) * s) / steps
      const py = from[1] + ((y - from[1]) * s) / steps
      for (let i = 0; i < 40; i++) {
        const a = Math.random() * Math.PI * 2
        const d = r * Math.pow(Math.random(), 1.8) * (i < 6 ? 0.5 : 1.6)
        paint.globalAlpha = i < 6 ? 0.35 : 0.5
        const dot = Math.random() * 1.1 + 0.3
        paint.fillRect(px + Math.cos(a) * d, py + Math.sin(a) * d, dot, dot)
      }
    }
    paint.globalAlpha = 1
    spray.last = [x, y]
  }

  /* ---------- the paste-ups ---------- */
  // the wall is covered edge to edge: columns of scraps stacked top to bottom, each overlapping the last,
  // a mix of photo prints, type posters, repeated runs of the same flyer, stickers and torn paper
  const WORDS = ['Nail', 'It', 'Halo', 'Break It', 'Birth', '4th EP', 'Out now', '17 · 04 · 26', 'Nail', 'Yves', 'Lolo Zouaï', 'Lexie Liu']
  const PHOTOS = ['Nail1', 'Nail2', 'Nail3', 'Nail4', 'Nail5', 'Nail6']
  function pasteUp() {
    const box = track.querySelector('.nl-paste')
    const W = wallWidth()
    const H = innerHeight
    const small = innerWidth < 700
    let seed = 41
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const pick = a => a[Math.floor(rnd() * a.length)]
    let html = ''
    let x = -20
    while (x < W + 20) {
      const cw = (small ? 110 : 170) + rnd() * (small ? 100 : 170)
      let y = -20 - rnd() * 40
      while (y < H + 10) {
        const ch = Math.min(cw * (0.6 + rnd() * 0.9), H * 0.42)
        const r = (rnd() - 0.5) * 6
        const style = `left:${(x + (rnd() - 0.5) * 14).toFixed(0)}px;top:${y.toFixed(0)}px;width:${(cw + 10).toFixed(0)}px;height:${ch.toFixed(0)}px;rotate:${r.toFixed(1)}deg`
        const k = rnd()
        if (k < 0.3) {
          // bare wall between paste-ups
        } else if (k < 0.5) {
          // a photo print: plain, faded to grey, or printed in red
          const tone = pick(['', 'is-bw', 'is-red', 'is-bw'])
          html += `<div class="nl-scrap nl-scrap--photo ${tone}" style="${style}"><img src="${imageUrl(pick(PHOTOS), 640)}" alt="" loading="lazy" decoding="async" style="object-position:${(rnd() * 100).toFixed(0)}% ${(rnd() * 60).toFixed(0)}%"></div>`
        } else if (k < 0.72) {
          // a type poster
          const word = pick(WORDS)
          const font = pick(['barber', 'mono', 'tag', 'barber'])
          const size = Math.min(ch * 0.55, (cw * 0.86) / (word.length * (font === 'mono' ? 0.66 : font === 'tag' ? 0.5 : 0.8)))
          html += `<div class="nl-scrap nl-scrap--type is-${pick(['cream', 'red', 'black', 'olive', 'cream'])} f-${font}" style="${style};font-size:${Math.max(14, size).toFixed(0)}px"><span>${word}</span></div>`
        } else if (k < 0.82) {
          // the same flyer pasted three times in a row
          const word = pick(['Nail', 'Halo', 'It', 'Birth'])
          const one = `<span><b>${word}</b><i>17.04</i></span>`
          html += `<div class="nl-scrap nl-scrap--run is-${pick(['red', 'cream'])}" style="${style}">${one}${one}${one}</div>`
        } else if (k < 0.93) {
          // torn paper left behind from an older poster
          const j = () => (rnd() * 10).toFixed(0)
          html += `<div class="nl-scrap nl-scrap--torn" style="${style};clip-path:polygon(0 ${j()}%,22% 0,48% ${j()}%,71% 0,100% ${j()}%,${100 - j()}% 52%,100% ${100 - j()}%,64% 100%,38% ${100 - j()}%,0 100%,${j()}% 48%)"></div>`
        } else {
          // a sticker on bare wall
          html += `<span class="nl-scrap nl-scrap--sticker is-${pick(['red', 'cream', 'black'])}" style="left:${(x + rnd() * cw * 0.5).toFixed(0)}px;top:${(y + rnd() * ch * 0.5).toFixed(0)}px;rotate:${(r * 3).toFixed(0)}deg">${pick(['Nail', '04', 'Birth', 'Halo'])}</span>`
        }
        y += k < 0.3 ? ch + 10 : ch - 8 - rnd() * 14
      }
      // now and then a whole stretch of wall is left bare
      x += rnd() < 0.18 ? cw + 60 + rnd() * 120 : cw - 6
    }
    box.style.width = `${W}px`
    box.innerHTML = html
  }

  // spray a tag on: the word reveals left to right, like the can passing over it
  const sprayOn = (tl, words, at, dur = 0.35) =>
    tl.fromTo(words, { clipPath: 'inset(-30% 100% -40% -20%)' }, { clipPath: 'inset(-30% -20% -40% -20%)', duration: dur, ease: 'power1.inOut' }, at)

  /* ---------- words sprayed all over the wall ---------- */
  const TAGS = ['Nail', 'It', 'Halo', 'Break It', 'Birth', 'Lolo', 'Lexie', 'Yves', '4th', '17.04', 'Nail', 'Halo']
  function wallTags() {
    const box = track.querySelector('.nl-walltags')
    const W = wallWidth()
    const H = innerHeight
    let seed = 17
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    let html = ''
    const step = innerWidth < 700 ? 150 : 210
    for (let x = 40, i = 0; x < W - 80; x += step * (0.7 + rnd() * 0.6), i++) {
      const word = TAGS[i % TAGS.length]
      const size = H * (0.09 + rnd() * 0.1)
      const tone = ['red', 'white', 'white', 'cream'][Math.floor(rnd() * 4)]
      // alternate high and low so the wall fills top to bottom
      const y = i % 2 ? H * (0.62 + rnd() * 0.2) : H * (0.06 + rnd() * 0.2)
      html += `<p class="nl-tag nl-walltag is-${tone}" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;font-size:${size.toFixed(0)}px;rotate:${((rnd() - 0.5) * 22).toFixed(0)}deg"><span class="nl-tag__w">${word}</span></p>`
    }
    box.style.width = `${W}px`
    box.innerHTML = html
  }

  function build() {
    const W = innerWidth
    pasteUp()
    sizeCan()
    wallTags()

    ctx = gsap.context(() => {
      const q = gsap.utils.selector(el)
      const dist = wallWidth() - W
      const brk = q('.nl-poster--break')[0]
      const xb = Math.min(dist, Math.max(0, brk.offsetLeft + brk.offsetWidth / 2 - W / 2)) // camera stop for the tear
      const w0 = 0.3
      // when the camera has travelled px along the wall (the stop on Break It counts as extra time)
      const timeAt = px => w0 + Math.min(px, xb) / W + (px > xb ? HOLD + (px - xb) / W : 0)
      // when an element's left edge comes into view
      const inView = node => timeAt(Math.max(0, node.offsetLeft - W * 0.85))

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: q('.nl-run')[0], start: 'top top', end: 'bottom bottom', scrub: 0.35, pin: stage, onUpdate: s => setProgress(s.progress) }
      })

      // the walk: along the wall to Break It, a stop, then on to the end
      tl.to(q('.nl-hint'), { opacity: 0, duration: 0.2 }, 0.1)
        .fromTo(track, { x: 0 }, { x: -xb, duration: xb / W }, w0)
        .to(track, { x: -dist, duration: (dist - xb) / W }, w0 + xb / W + HOLD)

      // the posters are already up; their titles are sprayed over them as they come into view
      q('.nl-poster--track').forEach(p => sprayOn(tl, p.querySelectorAll(':scope > .nl-tag .nl-tag__w, :scope > .nl-drop .nl-tag__w'), inView(p) + 0.15))

      // Break It: the paste gives way. one top corner lets go and it sags from the other, then it drops off the wall
      const tb = w0 + xb / W
      const drop = q('.nl-drop')
      gsap.set(q('.nl-birth .nl-tag__w'), { clipPath: 'inset(-30% 100% -40% -20%)' })
      gsap.set(drop, { transformOrigin: '92% 4%' })
      tl.to(drop, { rotation: -9, duration: 0.35, ease: 'power1.out' }, tb + 0.25)
        .to(drop, { rotation: -5, duration: 0.15, ease: 'sine.inOut' }, tb + 0.6)
        .to(drop, { yPercent: 160, xPercent: -6, rotation: -16, duration: 0.7, ease: 'power2.in' }, tb + 0.75)
      sprayOn(tl, q('.nl-birth .nl-tag__w'), tb + 1.15, 0.35)

      tl.to({}, { duration: 0.3 })

      // on arrival the NAIL tag sprays itself on
      sprayOn(gsap.timeline({ delay: 0.4 }), q('.nl-tag--title .nl-tag__w'), 0, 0.9)
    }, el)
  }

  function enter() {
    scroller.scrollTop = 0
    smooth = createSmooth({ wrapper: scroller, content: scroller.firstElementChild })
    ScrollTrigger.defaults({ scroller })
    const rebuild = () => {
      ctx?.revert()
      build()
      ScrollTrigger.refresh()
    }
    build()
    let timer
    onResize = () => {
      clearTimeout(timer)
      timer = setTimeout(rebuild, 250)
    }
    addEventListener('resize', onResize)
    document.fonts.ready.then(rebuild)
  }

  function leave() {
    removeEventListener('resize', onResize)
    ctx?.revert()
    smooth?.destroy()
    ScrollTrigger.defaults({ scroller: window })
  }

  return { id: 'nail', el, mount, enter, leave }
}

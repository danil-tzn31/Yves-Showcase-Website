import { gsap, ScrollTrigger, createSmooth, reducedMotion } from '../lib/smooth.js'
import { byId } from '../data/eras.js'
import { picture, imageUrl } from '../lib/picture.js'
import { paintHalftone, halftoneSprite } from '../lib/halftone.js'
import { setProgress } from '../ui/hud.js'
import '../styles/idid.css'

const era = byId.idid

const INK = { red: '#e1251b', black: '#0b0b0b' }
// lighter halftone curves for photos that print too heavy at the default
const TONES = { light: { lo: 0.17, hi: 0.86 }, soft: { lo: 0.22, hi: 0.95 } }
const FLOWERS = ['flower1', 'flower2', 'flower3']

// real flower cutouts, halftoned in code (see halftoneSprite); src is filled in on mount
const FLOWER = (n = 0, ink = 'red') =>
  `<img class="id-flower" data-flower="${FLOWERS[n % FLOWERS.length]}" data-ink="${ink}" alt="" aria-hidden="true">`

// a photo with a halftone layer on top; the pointer wipes the dots away to show the colour photo
const reveal = (name, cls = '', ink = '', tone = '') => `
  <div class="id-ht ${cls}" data-src="${imageUrl(name, 1280)}"${ink ? ` data-ink="${ink}"` : ''}${tone ? ` data-tone="${tone}"` : ''} data-cursor="reveal">
    ${picture(name, { sizes: '(max-width: 700px) 90vw, 50vw', className: 'id-ht__photo' })}
    <canvas class="id-ht__dots" aria-hidden="true"></canvas>
  </div>`

/*
 * Room 2 · I Did (2024). Scrolling moves through a pop-art magazine laid out as a staircase:
 * mostly sideways along each row, dropping down a floor twice.
 * Halftone photos resolve into colour under the pointer; flowers spin with scroll speed.
 */
export function createIdid() {
  const el = document.createElement('section')
  el.id = 'room-idid'
  el.className = 'idid'
  el.setAttribute('aria-label', 'I Did, 2024')

  let smooth, ctx, scroller, track, painted = false

  function mount() {
    el.innerHTML = `
      <div class="idid__scroller">
       <div class="idid__run">
        <div class="idid__pin">
          <div class="idid__track">

            <section class="id-p id-title">
              <h1 class="id-title__word"><span>I</span><span>Did</span></h1>
              ${reveal('Idid1', 'id-title__photo')}
              <p class="id-title__meta label">${era.type} · 14 · 11 · 2024</p>
              ${FLOWER(0, 'red')}
              <p class="id-hint label" aria-hidden="true">scroll →</p>
            </section>

            <section class="id-p id-spread">${picture('Idid2', { sizes: '150vh', className: 'id-spread__img' })}</section>

            <section class="id-p id-pair">
              ${reveal('Idid4')}
              ${reveal('Idid5')}
              <p class="id-pair__word" aria-hidden="true">Viola</p>
            </section>

            <section class="id-p id-list" aria-label="Tracklist">
              <ol>
                ${era.tracks.map((t, i) => `<li class="id-list__row${i === 0 ? ' is-lead' : ''}"><span class="id-list__n label">0${i + 1}</span><span class="id-list__t">${t}</span></li>`).join('')}
              </ol>
              ${picture('Idid8', { sizes: '(max-width: 700px) 70vw, 45vw', className: 'id-list__photo' })}
              ${FLOWER(2, 'black')}
            </section>

            <section class="id-p id-spread">${picture('Idid3', { sizes: '150vh', className: 'id-spread__img' })}</section>

            <section class="id-p id-dim">
              ${reveal('Idid7', 'id-dim__photo', 'black', 'soft')}
              <div class="id-dim__side">
                <p class="id-dim__word">Dim</p>
                <p class="id-dim__note label">#1 · TikTok US Viral 50 · 2025</p>
              </div>
            </section>

            <section class="id-p id-bloom" aria-label="I Did: Bloom deluxe">
              ${reveal('Idid6', 'id-bloom__photo', '', 'light')}
              <div class="id-bloom__main">
                <div class="id-bloom__field" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => FLOWER(i, ['red', 'black', 'red', 'red'][i % 4])).join('')}</div>
                <p class="id-bloom__word">Bloom</p>
                <ol class="id-bloom__tracks">
                  ${era.deluxe.tracks.map((t, i) => `<li><span class="label">0${i + 6}</span> ${t}</li>`).join('')}
                </ol>
              </div>
            </section>

            <section class="id-p id-end">
              <a class="id-end__next" href="#soft-error" data-go="soft" data-cursor="enter">
                <span class="label">next</span>
                <span class="id-end__word">Soft<br>Error →</span>
              </a>
              <a class="btn btn--dot id-end__ring" href="#ring" data-go="ring">↺ ring</a>
            </section>

          </div>
        </div>
       </div>
      </div>
    `
    scroller = el.querySelector('.idid__scroller')
    track = el.querySelector('.idid__track')

    el.querySelectorAll('.id-ht').forEach(h => {
      const move = e => {
        const r = h.getBoundingClientRect()
        h.style.setProperty('--x', `${e.clientX - r.left}px`)
        h.style.setProperty('--y', `${e.clientY - r.top}px`)
      }
      h.addEventListener('pointermove', move)
      h.addEventListener('pointerdown', move)
      h.addEventListener('pointerleave', () => h.style.setProperty('--x', '-999px'))
    })
    addEventListener('resize', () => !el.hidden && paintAll())

    el.querySelectorAll('.id-flower').forEach(f =>
      halftoneSprite(`${import.meta.env.BASE_URL}img/flowers/${f.dataset.flower}.webp`, { ink: INK[f.dataset.ink] }).then(url => (f.src = url))
    )
  }

  function paintAll() {
    el.querySelectorAll('.id-ht').forEach(h => paintHalftone(h.querySelector('canvas'), h.dataset.src, { cell: innerWidth < 700 ? 6 : 7, ...(h.dataset.ink && { ink: INK[h.dataset.ink] }), ...TONES[h.dataset.tone] }))
    painted = true
  }

  function enter() {
    scroller.scrollTop = 0
    smooth = createSmooth({ wrapper: scroller, content: scroller.firstElementChild })
    // focus the room's own scroller so the keyboard (arrows, space, page up/down) scrolls it
    scroller.tabIndex = -1
    scroller.focus({ preventScroll: true })
    ScrollTrigger.defaults({ scroller })
    if (!painted) paintAll()

    ctx = gsap.context(() => {
      const q = gsap.utils.selector(el)
      const panels = q('.id-p')
      // the magazine is laid out as a staircase: long rows read sideways, and twice the page drops down a floor
      const DROPS = ['id-list', 'id-bloom']
      let path = [] // camera stops: [x, y]
      let at = new Map() // panel -> scroll distance when it starts to come into view

      function layout() {
        const W = innerWidth
        const H = innerHeight
        track.classList.remove('is-laid')
        panels.forEach(p => (p.style.cssText = ''))
        const widths = panels.map(p => p.offsetWidth)
        let x = 0
        let y = 0
        let dist = 0
        path = [[0, 0]]
        at = new Map()
        const stop = (nx, ny) => {
          const [px, py] = path[path.length - 1]
          dist += Math.abs(nx - px) + Math.abs(ny - py)
          path.push([nx, ny])
        }
        panels.forEach((p, i) => {
          if (i > 0 && DROPS.some(c => p.classList.contains(c))) {
            // run to the end of this row, then drop a floor; the next row starts right under the last view
            stop(x - W, y)
            at.set(p, dist)
            y += H
            x -= W
            stop(x, y)
          } else {
            at.set(p, dist + Math.max(0, x - W - path[path.length - 1][0]))
          }
          p.style.cssText = `left:${x}px;top:${y}px;width:${widths[i]}px;z-index:${panels.length - i}`
          x += widths[i]
        })
        stop(x - W, y)
        track.style.width = `${Math.max(...panels.map((p, i) => parseFloat(p.style.left) + widths[i]))}px`
        track.style.height = `${y + H}px`
        track.classList.add('is-laid')
        return dist
      }

      // the stage stays put with CSS sticky (smooth on phones, where a scripted pin shakes during touch scrolling);
      // its parent is made tall enough to scroll the whole camera path
      const runway = scroller.firstElementChild
      const fit = () => { runway.style.height = `${innerHeight + total}px` }
      let total = layout()
      fit()
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: runway,
          start: 'top top',
          end: () => `+=${total}`,
          scrub: reducedMotion ? true : 0.8,
          invalidateOnRefresh: true,
          onRefreshInit: () => { total = layout(); fit() },
          onUpdate: s => {
            setProgress(s.progress)
            if (!reducedMotion) spin(s.getVelocity())
          }
        }
      })
      // the camera: one leg per stop, each as long as the distance it covers, so the speed never changes
      for (let i = 1; i < path.length; i++) {
        const k = i
        const len = Math.abs(path[k][0] - path[k - 1][0]) + Math.abs(path[k][1] - path[k - 1][1])
        tl.to(track, { x: () => -path[k][0], y: () => -path[k][1], duration: len || 1 })
      }

      if (reducedMotion) return

      gsap.from(q('.id-title__word span'), { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.1, delay: 0.3 })
      gsap.from(q('.id-title__photo'), { clipPath: 'inset(0 0 100% 0)', duration: 1.3, ease: 'expo.inOut', delay: 0.2 })

      // things that move faster than the page, across the time their panel is on screen
      const span = p => p.offsetWidth + innerWidth
      tl.fromTo(q('.id-pair__word'), { xPercent: 0 }, { xPercent: -60, duration: span(q('.id-pair')[0]) }, at.get(q('.id-pair')[0]))
      q('.id-spread').forEach(sp => tl.fromTo(sp.querySelector('img'), { xPercent: 0 }, { xPercent: 8, duration: span(sp) }, at.get(sp)))
      // along a row, each panel is tucked behind the one before it and slides out from under it,
      // like the next page pulled out from behind the one you're looking at
      const W = innerWidth
      panels.forEach((p, i) => {
        if (i === 0 || DROPS.some(c => p.classList.contains(c))) return
        const pw = p.offsetWidth
        // it always stays ahead of the screen's right edge, so nothing behind it ever shows
        tl.fromTo(p, { x: -pw }, { x: 0, duration: Math.min(pw, W) * 0.8, ease: 'power1.out' }, at.get(p))
      })

      // the tracklist and the bloom arrive as the page drops onto them
      tl.from(q('.id-list__row'), { xPercent: -40, opacity: 0, stagger: innerHeight * 0.08, duration: innerHeight * 0.5, ease: 'expo.out' }, at.get(q('.id-list')[0]) + innerHeight * 0.3)
      tl.from(q('.id-bloom .id-flower'), { scale: 0, rotation: -180, stagger: { each: innerHeight * 0.03, from: 'random' }, duration: innerHeight * 0.5, ease: 'back.out(1.7)' }, at.get(q('.id-bloom')[0]) + innerHeight * 0.2)
    }, el)

    document.fonts.ready.then(() => ScrollTrigger.refresh())
  }

  // flowers spin faster the faster you scroll
  let angle = 0
  function spin(v) {
    angle += Math.max(-40, Math.min(40, v / 60))
    el.querySelectorAll('.id-flower').forEach((f, i) => (f.style.rotate = `${angle * (i % 2 ? -1 : 1)}deg`))
  }

  function leave() {
    ctx?.revert()
    smooth?.destroy()
    ScrollTrigger.defaults({ scroller: window })
  }

  return { id: 'idid', el, mount, enter, leave }
}

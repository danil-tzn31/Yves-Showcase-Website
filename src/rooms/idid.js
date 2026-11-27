import { gsap, ScrollTrigger, createSmooth, reducedMotion } from '../lib/smooth.js'
import { byId } from '../data/eras.js'
import { picture, imageUrl } from '../lib/picture.js'
import { paintHalftone, halftoneSprite } from '../lib/halftone.js'
import { setProgress } from '../ui/hud.js'
import '../styles/idid.css'

const era = byId.idid

const INK = { red: '#e1251b', black: '#0b0b0b', cobalt: '#2c4fa3' }
const FLOWERS = ['flower1', 'flower2', 'flower3']

// real flower cutouts, halftoned in code (see halftoneSprite); src is filled in on mount
const FLOWER = (n = 0, ink = 'red') =>
  `<img class="id-flower" data-flower="${FLOWERS[n % FLOWERS.length]}" data-ink="${ink}" alt="" aria-hidden="true">`

// a photo with a halftone layer on top; the pointer wipes the dots away to show the colour photo
const reveal = (name, cls = '') => `
  <div class="id-ht ${cls}" data-src="${imageUrl(name, 1280)}" data-cursor="reveal">
    ${picture(name, { sizes: '(max-width: 700px) 90vw, 50vw', className: 'id-ht__photo' })}
    <canvas class="id-ht__dots" aria-hidden="true"></canvas>
  </div>`

/*
 * Room 2 · I Did (2024). Scrolling down moves the room sideways through a pop-art magazine.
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
              ${reveal('Idid6', 'id-dim__photo')}
              <div class="id-dim__side">
                <p class="id-dim__word">Dim</p>
                <p class="id-dim__note label">#1 · TikTok US Viral 50 · 2025</p>
              </div>
            </section>

            <section class="id-p id-bloom" aria-label="I Did: Bloom deluxe">
              <div class="id-bloom__main">
                <div class="id-bloom__field" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => FLOWER(i, ['red', 'cobalt', 'red', 'black'][i % 4])).join('')}</div>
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
    el.querySelectorAll('.id-ht').forEach(h => paintHalftone(h.querySelector('canvas'), h.dataset.src, { cell: innerWidth < 700 ? 7 : 9 }))
    painted = true
  }

  function enter() {
    scroller.scrollTop = 0
    smooth = createSmooth({ wrapper: scroller, content: scroller.firstElementChild })
    ScrollTrigger.defaults({ scroller })
    if (!painted) paintAll()

    ctx = gsap.context(() => {
      const q = gsap.utils.selector(el)
      const distance = () => track.scrollWidth - innerWidth

      // vertical scroll drives the horizontal track
      const move = gsap.to(track, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: q('.idid__pin')[0],
          start: 'top top',
          end: () => `+=${distance()}`,
          pin: true,
          scrub: reducedMotion ? true : 0.8,
          invalidateOnRefresh: true,
          onUpdate: s => {
            setProgress(s.progress)
            if (!reducedMotion) spin(s.getVelocity())
          }
        }
      })

      if (reducedMotion) return

      gsap.from(q('.id-title__word span'), { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.1, delay: 0.3 })
      gsap.from(q('.id-title__photo'), { clipPath: 'inset(0 0 100% 0)', duration: 1.3, ease: 'expo.inOut', delay: 0.2 })

      // elements that move faster than the track, keyed to their own panel
      const along = (target, vars, panel) =>
        gsap.to(target, { ...vars, ease: 'none', scrollTrigger: { trigger: panel, containerAnimation: move, start: 'left right', end: 'right left', scrub: true } })

      along(q('.id-pair__word'), { xPercent: -60 }, q('.id-pair')[0])
      along(q('.id-dim__word'), { yPercent: -30 }, q('.id-dim')[0])
      q('.id-spread__img').forEach(img => along(img.querySelector('img'), { xPercent: 8 }, img.parentElement))

      gsap.from(q('.id-list__row'), {
        xPercent: 40,
        opacity: 0,
        stagger: 0.08,
        duration: 0.9,
        ease: 'expo.out',
        scrollTrigger: { trigger: q('.id-list')[0], containerAnimation: move, start: 'left 70%' }
      })
      gsap.from(q('.id-bloom .id-flower'), {
        scale: 0,
        rotation: -180,
        stagger: { each: 0.05, from: 'random' },
        duration: 0.9,
        ease: 'back.out(1.7)',
        scrollTrigger: { trigger: q('.id-bloom')[0], containerAnimation: move, start: 'left 75%' }
      })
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

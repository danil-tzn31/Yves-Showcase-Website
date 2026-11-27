import { gsap, ScrollTrigger, createSmooth, reducedMotion } from '../lib/smooth.js'
import { byId } from '../data/eras.js'
import { picture } from '../lib/picture.js'
import { setProgress } from '../ui/hud.js'
import '../styles/cna.css'

const era = byId.cna

// the EP in order, one cut each
const CUTS = [
  { img: 'CandA4', n: '01', word: 'Too Much', feat: 'feat. AKRIILA', pos: [0.5, 0.35] },
  { img: 'CandA2', n: '02', word: 'Polaroid', pos: [0.5, 0.3] },
  { img: 'CandA1', n: '03', word: 'Hysteric', pos: [0.5, 0.25] },
  { img: 'CandA6', n: '04', word: 'Bat', pos: [0.72, 0.2] },
  { img: 'CandA5', n: '05', word: 'Adam', pos: [0.5, 0.42] }
]
// the opening frame: three of her side by side. The middle one is the first cut, seen through a slit
const SIDES = [
  { img: 'CandA5', pos: [0.55, 0.4] },
  { img: 'CandA6', pos: [0.74, 0.2] }
]
const ENDING = { img: 'CandA3', pos: [0.5, 0.45] }

// timeline units
const OPEN = 1 // the triptych opens out into the first cut
const CUT = 1.3 // each track
const at = i => OPEN + i * CUT

/*
 * Room 5 · Cute & Anxiety (2026), cut like the EP's highlight medley.
 * Washed-out film frames, two presences in every shot (the photo and its ghost, which trails the pointer),
 * giant glowing titles, smeared cuts between tracks, and the credits card at the end.
 * Only transforms and opacity move, so it stays smooth.
 */
export function createCna() {
  const el = document.createElement('section')
  el.id = 'room-cna'
  el.className = 'cna'
  el.setAttribute('aria-label', 'Cute & Anxiety, 2026')

  let smooth, ctx, scroller, stage, tick, st, tl
  const ghost = { x: 0, y: 0, tx: 0, ty: 0, moved: 0 }

  // a frame of film: the photo, and its ghost
  const frame = (img, pos, loading = 'lazy') => `
    <div class="cna-film" style="--ox:${pos[0] * 100}%;--oy:${pos[1] * 100}%">
      ${picture(img, { sizes: '100vw', className: 'cna-photo', loading })}
      <div class="cna-ghost" aria-hidden="true">${picture(img, { sizes: '100vw', className: 'cna-photo', loading })}</div>
    </div>`

  function mount() {
    el.innerHTML = `
      <div class="cna__scroller">
        <div class="cna__content">
          <section class="cna-run" aria-label="Cute & Anxiety, five tracks">
            <div class="cna-stage">
              ${SIDES.map((s, i) => `<div class="cna-side cna-side--${i ? 'r' : 'l'}">${frame(s.img, s.pos, 'eager')}</div>`).join('')}
              ${CUTS.map((c, i) => `
                <div class="cna-cut" data-i="${i}">
                  ${frame(c.img, c.pos, i < 2 ? 'eager' : 'lazy')}
                  <h2 class="cna-cut__title">
                    <span class="label">${c.n}</span>
                    <span class="cna-cut__word" style="--n:${c.word.length}">${c.word}</span>
                    ${c.feat ? `<span class="label">${c.feat}</span>` : ''}
                  </h2>
                </div>`).join('')}
              <div class="cna-end">
                ${frame(ENDING.img, ENDING.pos)}
                <div class="cna-credits">
                  <p class="cna-credits__neon">Cute &amp; Anxiety</p>
                  <ol class="cna-credits__list">
                    ${CUTS.map((c, i) => `<li><a href="#" data-cut="${i}"><span class="cna-credits__w">${c.word}</span>${c.feat ? `<span class="label">${c.feat}</span>` : ''}</a></li>`).join('')}
                  </ol>
                  <nav class="cna-credits__nav">
                    <a class="btn btn--dot" href="#ring" data-go="ring">Back to the ring ↺</a>
                    <a class="btn btn--dot" href="#loop" data-go="loop">start again · Loop →</a>
                  </nav>
                </div>
              </div>
              <div class="cna-open">
                <p class="label cna-open__kicker">The fifth extended play by Yves · 2026</p>
                <h1 class="cna-neon" data-t="Cute &amp; Anxiety">Cute &amp; Anxiety</h1>
              </div>
              <div class="cna-flash" aria-hidden="true"></div>
              <div class="cna-grain" aria-hidden="true"></div>
              <p class="cna-hint label" aria-hidden="true">scroll to play</p>
            </div>
          </section>
        </div>
      </div>
    `
    scroller = el.querySelector('.cna__scroller')
    stage = el.querySelector('.cna-stage')

    // the second presence trails the pointer
    stage.addEventListener('pointermove', e => {
      ghost.tx = (e.clientX / innerWidth - 0.5) * 70
      ghost.ty = (e.clientY / innerHeight - 0.5) * 40
      ghost.moved = performance.now()
    })

    // credits: each track jumps back to its cut
    el.querySelector('.cna-credits__list').addEventListener('click', e => {
      const a = e.target.closest('[data-cut]')
      if (!a || !st) return
      e.preventDefault()
      const t = at(+a.dataset.cut) + 0.5
      smooth?.lenis.scrollTo(st.start + (t / tl.duration()) * (st.end - st.start), { duration: 1.6 })
    })
  }

  function drift(t) {
    if (performance.now() - ghost.moved > 2500) {
      ghost.tx = Math.sin(t * 0.5) * 28
      ghost.ty = Math.cos(t * 0.7) * 14
    }
    ghost.x += (ghost.tx - ghost.x) * 0.06
    ghost.y += (ghost.ty - ghost.y) * 0.06
    stage.style.setProperty('--gx', `${ghost.x.toFixed(1)}px`)
    stage.style.setProperty('--gy', `${ghost.y.toFixed(1)}px`)
  }

  function enter() {
    scroller.scrollTop = 0
    smooth = createSmooth({ wrapper: scroller, content: scroller.firstElementChild })
    ScrollTrigger.defaults({ scroller })
    if (!reducedMotion) {
      tick = t => drift(t)
      gsap.ticker.add(tick)
    }

    ctx = gsap.context(() => {
      const q = gsap.utils.selector(el)
      const cuts = q('.cna-cut')
      const flash = q('.cna-flash')
      const last = CUTS.length - 1

      // starting states, set once up front so scrubbing back always returns to them
      gsap.set(q('.cna-cut:not([data-i="0"]), .cna-end'), { autoAlpha: 0, scaleX: 1.25 })
      gsap.set(q('.cna-cut__title, .cna-credits__neon'), { autoAlpha: 0, scaleX: 1.8 })
      gsap.set(q('.cna-credits__list li'), { autoAlpha: 0, y: 24 })
      gsap.set(q('.cna-credits__nav'), { autoAlpha: 0 })
      gsap.set(flash, { opacity: 0 })

      tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: q('.cna-run')[0], start: 'top top', end: 'bottom bottom', scrub: 0.6, pin: stage, onUpdate: s => setProgress(s.progress) }
      })
      st = tl.scrollTrigger

      // 0. the title smears away and the three frames part: the middle one becomes the first cut
      tl.to(q('.cna-hint'), { autoAlpha: 0, duration: 0.15 }, 0.1)
        .to(q('.cna-neon'), { scaleX: 2.4, autoAlpha: 0, duration: 0.45, ease: 'power2.in' }, 0.2)
        .to(q('.cna-open__kicker'), { autoAlpha: 0, duration: 0.2 }, 0.2)
        .to(q('.cna-side--l'), { xPercent: -100, duration: 0.6, ease: 'power2.inOut' }, 0.35)
        .to(q('.cna-side--r'), { xPercent: 100, duration: 0.6, ease: 'power2.inOut' }, 0.35)
        .fromTo(cuts[0], { clipPath: 'inset(0% 33.34% 0% 33.34%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'power2.inOut' }, 0.35)

      CUTS.forEach((c, i) => {
        const t = at(i)
        const cut = cuts[i]
        const title = cut.querySelector('.cna-cut__title')
        // slow push in on every frame for its whole time on screen
        tl.fromTo(cut.querySelector('.cna-film'), { scale: 1.12 }, { scale: 1, duration: CUT + 0.6 }, Math.max(0, t - 0.6))
          // the title stretches in, glowing, and smears out the other way
          .to(title, { scaleX: 1, autoAlpha: 1, duration: 0.3, ease: 'power3.out' }, t + 0.1)
          .to(title, { scaleX: 1.8, autoAlpha: 0, immediateRender: false, duration: 0.25, ease: 'power2.in' }, t + CUT - 0.4)
        // the cut to the next frame: the old one stretches sideways and burns out in a flash of light
        const next = i < last ? cuts[i + 1] : q('.cna-end')[0]
        const tc = t + CUT - 0.15
        tl.to(cut, { scaleX: 1.35, autoAlpha: 0, duration: 0.3, ease: 'power2.in' }, tc)
          .to(next, { autoAlpha: 1, scaleX: 1, duration: 0.35, ease: 'power2.out' }, tc + 0.1)
          .to(flash, { opacity: 0.75, duration: 0.12 }, tc + 0.05)
          .to(flash, { opacity: 0, duration: 0.25 }, tc + 0.17)
      })

      // the credits card: the neon title, then the five tracks one by one
      const te = at(CUTS.length) + 0.1
      tl.fromTo(q('.cna-end .cna-film'), { scale: 1.1 }, { scale: 1, duration: 1.4 }, te - 0.2)
        .to(q('.cna-credits__neon'), { scaleX: 1, autoAlpha: 1, duration: 0.35, ease: 'power3.out' }, te)
        .to(q('.cna-credits__list li'), { autoAlpha: 1, y: 0, duration: 0.25, stagger: 0.1, ease: 'power2.out' }, te + 0.2)
        .to(q('.cna-credits__nav'), { autoAlpha: 1, duration: 0.25 }, te + 0.8)
        .to({}, { duration: 0.4 })

      if (reducedMotion) return
      gsap.from(q('.cna-open'), { opacity: 0, duration: 1.2, ease: 'power2.out', delay: 0.3 })
      gsap.from(q('.cna-side'), { opacity: 0, duration: 0.8, stagger: 0.15, delay: 0.1 })
    }, el)

    document.fonts.ready.then(() => ScrollTrigger.refresh())
  }

  function leave() {
    if (tick) gsap.ticker.remove(tick)
    ctx?.revert()
    smooth?.destroy()
    st = tl = null
    ScrollTrigger.defaults({ scroller: window })
  }

  return { id: 'cna', el, mount, enter, leave }
}

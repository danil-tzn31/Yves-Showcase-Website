import { gsap, ScrollTrigger, createSmooth, reducedMotion } from '../lib/smooth.js'
import { byId } from '../data/eras.js'
import { picture, imageUrl } from '../lib/picture.js'
import { pointer } from '../ui/cursor.js'
import { setProgress } from '../ui/hud.js'
import '../styles/loop.css'

const era = byId.loop
const FISH = `${import.meta.env.BASE_URL}img/goldfish.webp`
// one photo per track: Diorama, Loop, Afterglow, Goldfish
const PHOTOS = ['Loop1', 'Loop6', 'Loop4', 'Loop5']

/*
 * Room 1 · Loop (2024). Vertical scroll, every section full-bleed.
 * 1. LOOP cut out of a sky-blue wall; scrolling flies through a letter into the photo behind.
 * 2. Rows of photos and track names that slide in opposite directions.
 * 3. Four full-height track columns; the hovered one opens.
 * 4. Full-bleed outro: on to I Did, or loop back to the top.
 */
export function createLoop() {
  const el = document.createElement('section')
  el.id = 'room-loop'
  el.className = 'loop'
  el.setAttribute('aria-label', 'Loop, 2024')

  let smooth, ctx, scroller, school
  let fishes = []

  const row = (names, cls) =>
    `<div class="lp-row ${cls}">${[...names, ...names].map(n => picture(n, { sizes: '40vw', className: 'lp-row__img' })).join('')}</div>`
  const band = (words, cls) =>
    `<div class="lp-band ${cls}" aria-hidden="true">${Array(4).fill(words.join(' · ')).join(' · ')}</div>`

  function mount() {
    el.innerHTML = `
      <div class="loop__scroller">
        <div class="loop__content">

          <section class="lp-gate" aria-label="Loop">
            <div class="lp-gate__stage">
              <div class="lp-gate__photo" style="background-image:url(${imageUrl('Loop3', 2048)})"></div>
              <svg class="lp-gate__wall" aria-hidden="true">
                <defs>
                  <mask id="lp-cut" maskUnits="userSpaceOnUse" x="-2000" y="-2000" width="5600" height="4900">
                    <rect x="-2000" y="-2000" width="5600" height="4900" fill="#fff"/>
                    <text class="lp-gate__word" text-anchor="middle" fill="#000"></text>
                  </mask>
                </defs>
                <rect x="-2000" y="-2000" width="5600" height="4900" class="lp-gate__fill" mask="url(#lp-cut)"/>
              </svg>
              <h1 class="sr-only">Loop</h1>
              <p class="lp-gate__meta lp-gate__meta--l label">${era.type}</p>
              <p class="lp-gate__meta lp-gate__meta--r label">29 · 05 · 2024</p>
              <p class="lp-gate__dots" aria-hidden="true">dreaming fine days with yves</p>
              <p class="lp-hint label" aria-hidden="true">scroll</p>
            </div>
          </section>

          <section class="lp-rows" aria-label="Photos">
            ${band(['diorama', 'loop', 'afterglow', 'goldfish'], 'lp-band--a')}
            ${row(['Loop2', 'Loop6', 'Loop4', 'Loop1', 'Loop5', 'Loop3'], 'lp-row--a')}
            ${band(['lil cherry', 'paix per mil', '2024', 'yves'], 'lp-band--b')}
            ${row(['Loop5', 'Loop3', 'Loop6', 'Loop2', 'Loop1', 'Loop4'], 'lp-row--b')}
          </section>

          <section class="lp-cols" aria-label="Tracklist">
            ${era.tracks
              .map(
                (t, i) => `
              <button class="lp-col${i === 1 ? ' is-open' : ''}" data-cursor="open" aria-expanded="${i === 1}">
                ${picture(PHOTOS[i], { sizes: '(max-width: 700px) 100vw, 60vw', className: 'lp-col__img' })}
                <span class="lp-col__n">0${i + 1}</span>
                <span class="lp-col__t">${t}</span>
              </button>`
              )
              .join('')}
          </section>

          <footer class="lp-out">
            ${picture('Loop2', { sizes: '100vw', className: 'lp-out__img' })}
            <a class="lp-out__next" href="#i-did" data-go="idid" data-cursor="enter">
              <span class="label">next</span>
              <span class="lp-out__word">I Did →</span>
            </a>
            <div class="lp-out__nav">
              <button class="btn btn--dot lp-again">↺ loop again</button>
              <a class="btn btn--dot" href="#ring" data-go="ring">ring</a>
            </div>
          </footer>

        </div>
      </div>
      <div class="lp-school" aria-hidden="true"></div>
    `

    scroller = el.querySelector('.loop__scroller')
    school = el.querySelector('.lp-school')

    addEventListener('resize', () => !el.hidden && fitGate())

    const cols = [...el.querySelectorAll('.lp-col')]
    const open = c => cols.forEach(x => {
      x.classList.toggle('is-open', x === c)
      x.setAttribute('aria-expanded', String(x === c))
    })
    cols.forEach(c => {
      c.addEventListener('pointerenter', e => e.pointerType === 'mouse' && open(c))
      c.addEventListener('click', () => open(c))
      c.addEventListener('focus', () => open(c))
    })
    el.querySelector('.lp-again').addEventListener('click', () => smooth?.lenis.scrollTo(0, { duration: 2.2 }))
  }

  function buildSchool() {
    school.innerHTML = ''
    fishes = Array.from({ length: innerWidth < 700 ? 4 : 7 }, (_, i) => {
      const img = document.createElement('img')
      img.src = FISH
      img.alt = ''
      const w = 50 + Math.random() * 120
      img.style.width = `${w}px`
      school.append(img)
      return { el: img, w, x: Math.random() * innerWidth, y: Math.random() * innerHeight, speed: (0.3 + Math.random()) * (i % 2 ? -1 : 1), phase: Math.random() * 6, fx: 0, fy: 0, depth: w / 170 }
    })
  }

  // fish drift across the room, react to scroll, and dart away from the pointer
  let lastScroll = 0
  function swim() {
    const st = scroller.scrollTop
    const dy = st - lastScroll
    lastScroll = st
    for (const f of fishes) {
      f.phase += 0.02
      f.x += f.speed
      f.y += Math.sin(f.phase) * 0.5 - dy * f.depth * 0.3
      const dx = f.x + f.w / 2 - pointer.x
      const dyp = f.y - pointer.y
      const dist = Math.hypot(dx, dyp) || 1
      if (pointer.active && dist < 170) {
        f.fx += (dx / dist) * 2.4
        f.fy += (dyp / dist) * 2.4
      }
      f.fx *= 0.92
      f.fy *= 0.92
      f.x += f.fx
      f.y += f.fy
      if (f.x > innerWidth + 180) f.x = -f.w - 40
      if (f.x < -f.w - 180) f.x = innerWidth + 40
      if (f.y < -90) f.y = innerHeight + 40
      if (f.y > innerHeight + 90) f.y = -70
      f.el.style.transform = `translate(${f.x}px, ${f.y}px) scaleX(${f.speed + f.fx < 0 ? -1 : 1})`
    }
  }

  // size the cut-out word to fill the screen: one line on wide screens, LO / OP on tall ones
  function fitGate() {
    const svg = el.querySelector('.lp-gate__wall')
    const word = el.querySelector('.lp-gate__word')
    const w = innerWidth
    const h = innerHeight
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
    const lines = h / w > 1.15 ? ['LO', 'OP'] : ['LOOP']
    word.innerHTML = lines.map(l => `<tspan x="${w / 2}">${l}</tspan>`).join('')
    word.style.fontSize = '100px'
    const longest = Math.max(...[...word.children].map(s => s.getComputedTextLength()))
    const size = Math.min((100 * w * 0.94) / longest, (h * 0.82) / lines.length / 0.78)
    word.style.fontSize = `${size}px`
    const lh = size * 0.8
    const top = h / 2 - (lh * lines.length) / 2 + lh * 0.92
    ;[...word.children].forEach((s, i) => s.setAttribute('y', top + i * lh))
  }

  // the point the camera flies into: the middle of the L's upright stroke
  function gateOrigin() {
    const word = el.querySelector('.lp-gate__word')
    const svg = el.querySelector('.lp-gate__wall')
    if (!word.getNumberOfChars()) fitGate()
    const box = word.getExtentOfChar(0)
    // viewBox matches the viewport 1:1, so SVG units are pixels
    return `${box.x + box.width * 0.2}px ${box.y + box.height * 0.6}px`
  }

  function enter() {
    scroller.scrollTop = 0
    fitGate()
    smooth = createSmooth({ wrapper: scroller, content: scroller.firstElementChild })
    // focus the room's own scroller so the keyboard (arrows, space, page up/down) scrolls it
    scroller.tabIndex = -1
    scroller.focus({ preventScroll: true })
    ScrollTrigger.defaults({ scroller })

    ctx = gsap.context(() => {
      const q = gsap.utils.selector(el)

      ScrollTrigger.create({ trigger: q('.loop__content')[0], start: 'top top', end: 'bottom bottom', onUpdate: s => setProgress(s.progress) })

      if (reducedMotion) return

      // 1. fly through the L into the photo
      gsap.from(q('.lp-gate__word'), { opacity: 0, duration: 1.2, ease: 'power2.out', delay: 0.3 })
      gsap.from(q('.lp-gate__meta, .lp-gate__dots'), { opacity: 0, y: 12, duration: 0.8, stagger: 0.1, delay: 0.8 })
      gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: q('.lp-gate')[0], start: 'top top', end: 'bottom bottom', scrub: 0.5, pin: q('.lp-gate__stage')[0], invalidateOnRefresh: true }
      })
        .to(q('.lp-gate__meta, .lp-gate__dots, .lp-hint'), { opacity: 0, duration: 0.15 }, 0)
        .fromTo(q('.lp-gate__wall'), { scale: 1 }, { scale: 60, transformOrigin: () => gateOrigin(), duration: 1, ease: 'power2.in' }, 0)
        .fromTo(q('.lp-gate__photo'), { scale: 1.25 }, { scale: 1, duration: 1 }, 0)

      // 2. rows slide in opposite directions
      const rowsST = { trigger: q('.lp-rows')[0], start: 'top bottom', end: 'bottom top', scrub: true }
      gsap.fromTo(q('.lp-row--a'), { xPercent: 0 }, { xPercent: -30, ease: 'none', scrollTrigger: rowsST })
      gsap.fromTo(q('.lp-row--b'), { xPercent: -30 }, { xPercent: 0, ease: 'none', scrollTrigger: { ...rowsST } })
      gsap.fromTo(q('.lp-band--a'), { xPercent: -10 }, { xPercent: -40, ease: 'none', scrollTrigger: { ...rowsST } })
      gsap.fromTo(q('.lp-band--b'), { xPercent: -40 }, { xPercent: -10, ease: 'none', scrollTrigger: { ...rowsST } })

      // 3. columns rise in
      gsap.from(q('.lp-col'), { yPercent: 30, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: q('.lp-cols')[0], start: 'top 70%' } })

      // 4. outro word slides up
      gsap.from(q('.lp-out__word'), { yPercent: 60, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: q('.lp-out')[0], start: 'top 60%' } })
      gsap.fromTo(q('.lp-out__img'), { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: q('.lp-out')[0], start: 'top bottom', end: 'bottom bottom', scrub: true } })
    }, el)

    if (!reducedMotion) {
      buildSchool()
      gsap.ticker.add(swim)
    }
    document.fonts.ready.then(() => {
      fitGate()
      ScrollTrigger.refresh()
    })
  }

  function leave() {
    gsap.ticker.remove(swim)
    ctx?.revert()
    smooth?.destroy()
    ScrollTrigger.defaults({ scroller: window })
    school.innerHTML = ''
  }

  return { id: 'loop', el, mount, enter, leave }
}

import { gsap, reducedMotion } from '../lib/smooth.js'
import { byId } from '../data/eras.js'
import { picture, imageUrl } from '../lib/picture.js'
import { setProgress } from '../ui/hud.js'
import '../styles/soft.css'

const era = byId.soft
const SHOTS = ['SoftError1', 'SoftError2', 'SoftError3', 'SoftError4']

// windows on the studio floor; x / y are fractions of the stage, w is in vmin
const WINDOWS = [
  { type: 'photo', file: 'IMG_0001.jpg', img: 'SoftError1', x: 0.17, y: 0.26, w: 48 },
  { type: 'track', file: 'white_cat.err', i: 0, x: 0.36, y: 0.16, w: 41 },
  { type: 'news', file: 'daily_news.txt', x: 0.62, y: 0.2, w: 55 },
  { type: 'photo', file: 'IMG_0004.jpg', img: 'SoftError4', x: 0.84, y: 0.28, w: 43 },
  { type: 'track', file: 'soap.err', i: 1, x: 0.1, y: 0.62, w: 38 },
  { type: 'log', file: 'latency.log', x: 0.3, y: 0.78, w: 48 },
  { type: 'track', file: 'aibo.err', i: 2, x: 0.7, y: 0.5, w: 36 },
  { type: 'photo', file: 'IMG_0003.jpg', img: 'SoftError3', x: 0.53, y: 0.8, w: 50 },
  { type: 'track', file: 'touch.err', i: 3, x: 0.88, y: 0.66, w: 43 },
  { type: 'photo', file: 'IMG_0002.jpg', img: 'SoftError2', x: 0.27, y: 0.47, w: 36 },
  { type: 'track', file: 'study.err', i: 4, x: 0.76, y: 0.88, w: 34 },
  { type: 'track', file: 'mom.err', i: 5, x: 0.07, y: 0.9, w: 34 },
  { type: 'deluxe', file: 'ex_machina.x', x: 0.46, y: 0.32, w: 36 },
  { type: 'next', file: 'next_room.exe', x: 0.94, y: 0.92, w: 36 }
]

// caution tapes across the floor
const TAPE_TEXT = `${'soft error · emotional latency · white cat · '.repeat(8)}`
const TAPES = [1, 2, 3].map(n => `<div class="se-tape se-tape--${n}" aria-hidden="true"><span>${TAPE_TEXT}</span><span>${TAPE_TEXT}</span></div>`).join('')

const LOG = era.tracks.map((t, i) => `[0${i + 1}] ${t.toLowerCase()} ........ latency ${180 + i * 37}ms`)

/*
 * Room 3 · Soft Error (2025). A studio floor bigger than the screen, scattered with error windows.
 * Drag (or scroll) to pan in any direction. Drag windows by their bars, close them into the taskbar.
 * The cursor is a viewfinder: click empty floor to take a shot.
 */
export function createSoft() {
  const el = document.createElement('section')
  el.id = 'room-soft'
  el.className = 'soft'
  el.setAttribute('aria-label', 'Soft Error, 2025')

  let stage, dock, strip, flash, mapView
  const cam = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0 }
  let W = 0
  let H = 0
  let z = 10
  let pan = null
  let shot = 0

  function body(w) {
    if (w.type === 'photo') return picture(w.img, { sizes: `${w.w}vmin`, className: 'se-win__img' })
    if (w.type === 'track')
      return `<span class="se-err label">⚠ error 0x0${w.i + 1}</span>
        <span class="se-win__name">${era.tracks[w.i].replace(/ \(feat\..*\)/, '')}</span>
        ${/feat\./.test(era.tracks[w.i]) ? `<span class="label se-feat">${era.tracks[w.i].match(/\((feat\.[^)]+)\)/)[1]}</span>` : ''}
        <button class="se-play label" data-cursor="hover">▶ run</button>
        <span class="se-eq" aria-hidden="true">${'<i></i>'.repeat(14)}</span>`
    if (w.type === 'news')
      return `<span class="label">daily news · 07 · 08 · 2025</span>
        <span class="se-news">Emotional<br>Latency</span>
        <span class="label se-news__sub">3rd EP · Paix Per Mil</span>`
    if (w.type === 'log') return `<pre class="se-log">${LOG.join('\n')}\n&gt; <span class="se-caret">_</span></pre>`
    if (w.type === 'deluxe')
      return `<span class="se-err label">Soft Error: X · deluxe</span>
        <span class="se-win__name se-win__name--x">Ex<br>Machina</span>`
    return `<span class="se-err label">⚠ end of room</span>
      <a class="btn" href="#nail" data-go="nail">Next · Nail →</a>
      <a class="btn btn--dot" href="#ring" data-go="ring">↺ ring</a>`
  }

  function mount() {
    el.innerHTML = `
      <div class="se-stage" data-cursor="shoot">
        ${TAPES}
        <h1 class="se-title" aria-label="Soft Error"><span data-t="SOFT">SOFT</span><span data-t="ERROR">ERROR</span></h1>
        ${WINDOWS.map(
          (w, i) => `
          <article class="se-win se-win--${w.type}" data-i="${i}" style="--w:${w.w}vmin" aria-label="${w.file}">
            <header class="se-win__bar" data-cursor="drag">
              <button class="se-win__close" aria-label="Close ${w.file}"></button><i></i><i></i>
              <span class="label">${w.file}</span>
            </header>
            <div class="se-win__body">${body(w)}</div>
          </article>`
        ).join('')}
      </div>
      <div class="se-flash" aria-hidden="true"></div>
      <footer class="se-bar">
        <span class="se-bar__os label">soft error os</span>
        <div class="se-bar__dock" aria-label="Closed windows"></div>
        <div class="se-bar__strip" aria-label="Your shots"></div>
        <div class="se-map" aria-hidden="true"><i></i></div>
      </footer>
      <p class="se-hint label" aria-hidden="true">drag to explore · click to shoot</p>
    `
    stage = el.querySelector('.se-stage')
    dock = el.querySelector('.se-bar__dock')
    strip = el.querySelector('.se-bar__strip')
    flash = el.querySelector('.se-flash')
    mapView = el.querySelector('.se-map i')

    el.querySelectorAll('.se-win').forEach(winEvents)
    stage.addEventListener('pointerdown', panStart)
    addEventListener('pointermove', panMove)
    addEventListener('pointerup', panEnd)
    el.addEventListener('wheel', e => {
      e.preventDefault()
      cam.tx -= e.shiftKey ? e.deltaY : e.deltaX
      cam.ty -= e.shiftKey ? 0 : e.deltaY
      clampCam()
    }, { passive: false })
    addEventListener('keydown', e => {
      if (el.hidden) return
      const step = 160
      if (e.key === 'ArrowLeft') cam.tx += step
      else if (e.key === 'ArrowRight') cam.tx -= step
      else if (e.key === 'ArrowUp') cam.ty += step
      else if (e.key === 'ArrowDown') cam.ty -= step
      else return
      clampCam()
    })
    addEventListener('resize', () => !el.hidden && layout())
  }

  function layout() {
    W = Math.max(innerWidth * 2, 1500)
    H = Math.max(innerHeight * 2, 1300)
    stage.style.width = `${W}px`
    stage.style.height = `${H}px`
    el.querySelectorAll('.se-win').forEach(win => {
      const w = WINDOWS[win.dataset.i]
      if (win.dataset.moved) return
      win.style.left = `${w.x * W - win.offsetWidth / 2}px`
      win.style.top = `${w.y * H - win.offsetHeight / 2}px`
    })
    clampCam()
  }

  function clampCam() {
    cam.tx = Math.min(0, Math.max(innerWidth - W, cam.tx))
    cam.ty = Math.min(0, Math.max(innerHeight - H, cam.ty))
  }

  function winEvents(win) {
    const bar = win.querySelector('.se-win__bar')
    let drag = null
    win.addEventListener('pointerdown', e => {
      e.stopPropagation()
      win.style.zIndex = ++z
    })
    bar.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return
      drag = { x: e.clientX, y: e.clientY, l: win.offsetLeft, t: win.offsetTop }
      bar.setPointerCapture(e.pointerId)
      win.classList.add('is-dragging')
    })
    bar.addEventListener('pointermove', e => {
      if (!drag) return
      win.style.left = `${drag.l + e.clientX - drag.x}px`
      win.style.top = `${drag.t + e.clientY - drag.y}px`
      win.dataset.moved = '1'
    })
    bar.addEventListener('pointerup', () => {
      drag = null
      win.classList.remove('is-dragging')
    })

    win.querySelector('.se-win__close').addEventListener('click', () => minimise(win))
    const play = win.querySelector('.se-play')
    play?.addEventListener('click', () => {
      const on = win.classList.toggle('is-running')
      play.textContent = on ? '■ stop' : '▶ run'
      if (on && !reducedMotion) glitch(win)
    })
  }

  function glitch(win) {
    gsap.timeline()
      .to(win, { x: -8, skewX: 8, duration: 0.05, ease: 'steps(1)' })
      .to(win, { x: 6, skewX: -4, duration: 0.05, ease: 'steps(1)' })
      .to(win, { x: 0, skewX: 0, duration: 0.05, ease: 'steps(1)' })
  }

  function minimise(win) {
    const file = WINDOWS[win.dataset.i].file
    const tab = document.createElement('button')
    tab.className = 'se-tab label'
    tab.textContent = file
    tab.addEventListener('click', () => {
      tab.remove()
      win.hidden = false
      win.style.zIndex = ++z
      if (!reducedMotion) gsap.from(win, { scale: 0.2, opacity: 0, duration: 0.4, ease: 'back.out(1.6)' })
    })
    const done = () => {
      win.hidden = true
      dock.append(tab)
    }
    if (reducedMotion) return done()
    gsap.to(win, { scale: 0.1, opacity: 0, y: 200, duration: 0.35, ease: 'power3.in', onComplete: () => {
      gsap.set(win, { clearProps: 'all' })
      done()
    } })
  }

  function panStart(e) {
    pan = { x: e.clientX, y: e.clientY, cx: cam.tx, cy: cam.ty, moved: false, lx: e.clientX, ly: e.clientY }
    cam.vx = cam.vy = 0
  }
  function panMove(e) {
    if (!pan || el.hidden) return
    const dx = e.clientX - pan.x
    const dy = e.clientY - pan.y
    if (Math.hypot(dx, dy) > 6) {
      pan.moved = true
      el.classList.add('is-panning')
    }
    cam.vx = e.clientX - pan.lx
    cam.vy = e.clientY - pan.ly
    pan.lx = e.clientX
    pan.ly = e.clientY
    cam.tx = pan.cx + dx
    cam.ty = pan.cy + dy
    clampCam()
  }
  function panEnd(e) {
    if (!pan) return
    if (!pan.moved && !el.hidden) shoot(e)
    else if (!reducedMotion) {
      cam.tx += cam.vx * 14
      cam.ty += cam.vy * 14
      clampCam()
    }
    pan = null
    el.classList.remove('is-panning')
  }

  // flash, then a print of the shot drops into the strip on the taskbar
  function shoot() {
    if (!reducedMotion) gsap.fromTo(flash, { opacity: 1 }, { opacity: 0, duration: 0.6, ease: 'power2.out' })
    const img = document.createElement('img')
    img.src = imageUrl(SHOTS[shot++ % SHOTS.length], 640)
    img.alt = ''
    strip.append(img)
    if (strip.children.length > 6) strip.firstElementChild.remove()
    if (!reducedMotion) gsap.from(img, { y: -120, rotation: -25, opacity: 0, duration: 0.5, ease: 'back.out(1.4)' })
  }

  function frame() {
    const k = reducedMotion ? 1 : 0.14
    cam.x += (cam.tx - cam.x) * k
    cam.y += (cam.ty - cam.y) * k
    stage.style.transform = `translate3d(${cam.x}px, ${cam.y}px, 0)`
    const px = -cam.x / (W - innerWidth || 1)
    const py = -cam.y / (H - innerHeight || 1)
    setProgress((px + py) / 2)
    mapView.style.cssText = `left:${(-cam.x / W) * 100}%;top:${(-cam.y / H) * 100}%;width:${(innerWidth / W) * 100}%;height:${(innerHeight / H) * 100}%`
  }

  function enter() {
    layout()
    cam.tx = cam.x = -(W - innerWidth) / 2
    cam.ty = cam.y = -(H - innerHeight) / 2
    gsap.ticker.add(frame)
    if (reducedMotion) return
    // windows pop up like a cascade of system errors
    gsap.from(el.querySelectorAll('.se-win:not([hidden])'), {
      scale: 0.3,
      opacity: 0,
      duration: 0.45,
      ease: 'back.out(1.8)',
      stagger: { each: 0.06, from: 'center' },
      delay: 0.4,
      clearProps: 'transform,opacity'
    })
  }

  function leave() {
    gsap.ticker.remove(frame)
    pan = null
  }

  return { id: 'soft', el, mount, enter, leave }
}

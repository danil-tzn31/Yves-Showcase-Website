import { gsap, reducedMotion } from '../lib/smooth.js'
import { byId } from '../data/eras.js'
import { picture, imageUrl } from '../lib/picture.js'
import { setProgress } from '../ui/hud.js'
import '../styles/soft.css'

const era = byId.soft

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
 * Over photos the cursor is a viewfinder: click to capture into the taskbar strip. ▶ play always fails.
 */
export function createSoft() {
  const el = document.createElement('section')
  el.id = 'room-soft'
  el.className = 'soft'
  el.setAttribute('aria-label', 'Soft Error, 2025')

  let stage, dock, strip, mapView
  const cam = { x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0 }
  let W = 0
  let H = 0
  let z = 10
  let pan = null

  function body(w) {
    if (w.type === 'photo') return picture(w.img, { sizes: `${w.w}vmin`, className: 'se-win__img' })
    if (w.type === 'track')
      return `<span class="se-err label">⚠ error 0x0${w.i + 1}</span>
        <span class="se-win__name">${era.tracks[w.i].replace(/ \(feat\..*\)/, '')}</span>
        ${/feat\./.test(era.tracks[w.i]) ? `<span class="label se-feat">${era.tracks[w.i].match(/\((feat\.[^)]+)\)/)[1]}</span>` : ''}
        <button class="se-play label" data-cursor="hover">▶ play</button>
        <span class="se-eq" aria-hidden="true">${'<i></i>'.repeat(14)}</span>
        <span class="se-load" aria-hidden="true"><i></i></span>`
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
      <div class="se-stage">
        ${TAPES}
        <h1 class="se-title" aria-label="Soft Error"><span data-t="SOFT">SOFT</span><span data-t="ERROR">ERROR</span></h1>
        ${WINDOWS.map(
          (w, i) => `
          <article class="se-win se-win--${w.type}" data-i="${i}"${w.type === 'photo' ? ' data-cursor="shoot"' : ''} style="--w:${w.w}vmin" aria-label="${w.file}">
            <header class="se-win__bar" data-cursor="drag">
              <button class="se-win__close" aria-label="Close ${w.file}"></button><i></i><i></i>
              <span class="label">${w.file}</span>
            </header>
            <div class="se-win__body">${body(w)}</div>
          </article>`
        ).join('')}
      </div>
      <footer class="se-bar">
        <span class="se-bar__os label">soft error os</span>
        <div class="se-bar__dock" role="group" aria-label="Closed windows"></div>
        <div class="se-bar__strip" role="group" aria-label="Your shots"></div>
        <div class="se-map" aria-hidden="true"><i></i></div>
      </footer>
      <p class="se-hint label" aria-hidden="true">drag to explore · ${matchMedia('(hover: none)').matches ? 'tap' : 'click'} a photo to capture it</p>
    `
    stage = el.querySelector('.se-stage')
    dock = el.querySelector('.se-bar__dock')
    strip = el.querySelector('.se-bar__strip')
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
    // tabbing to a window somewhere off screen pans the floor over to it
    stage.addEventListener('focusin', e => {
      const win = e.target.closest('.se-win')
      if (!win) return
      stage.scrollLeft = stage.scrollTop = 0 // the browser may try to scroll it into view itself
      cam.tx = innerWidth / 2 - (win.offsetLeft + win.offsetWidth / 2)
      cam.ty = (innerHeight - barH()) / 2 - (win.offsetTop + win.offsetHeight / 2)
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
      // keep every window fully on the floor, with room for its shadow
      const m = 48
      win.style.left = `${Math.min(W - win.offsetWidth - m, Math.max(m, w.x * W - win.offsetWidth / 2))}px`
      win.style.top = `${Math.min(H - win.offsetHeight - m, Math.max(m, w.y * H - win.offsetHeight / 2))}px`
    })
    clampCam()
  }

  const barH = () => el.querySelector('.se-bar').offsetHeight

  // the hint fades away once you start moving around
  const hideHint = () => el.querySelector('.se-hint').classList.add('is-gone')

  function clampCam() {
    cam.tx = Math.min(0, Math.max(innerWidth - W, cam.tx))
    if (cam.tx !== cam.x || cam.ty !== cam.y) hideHint()
    // the taskbar covers the bottom of the screen, so the floor can scroll up past it
    cam.ty = Math.min(0, Math.max(innerHeight - barH() - H, cam.ty))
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
    win.querySelector('.se-play')?.addEventListener('click', () => fail(win))
    if (win.classList.contains('se-win--photo')) win.querySelector('.se-win__body').addEventListener('click', () => capture(win))
  }

  const GLYPHS = '▓▒░#%&@$!?/\\<>01'
  const scramble = (node, text, t) =>
    (node.textContent = [...text].map(c => (c === ' ' || Math.random() < t ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join(''))

  /*
   * The music never plays: ▶ play loads to 87%, hangs, the title scrambles,
   * the window leaves a trail of copies like a frozen desktop, and an error dialog pops up.
   */
  function fail(win) {
    if (win.classList.contains('is-busy')) return
    const w = WINDOWS[win.dataset.i]
    const track = era.tracks[w.i].replace(/ \(feat\..*\)/, '')
    const name = win.querySelector('.se-win__name')
    const play = win.querySelector('.se-play')
    const bar = win.querySelector('.se-load i')
    win.querySelector('.se-dialog')?.remove()
    win.classList.add('is-busy', 'is-running')
    play.textContent = 'loading…'

    const dialog = () => {
      win.classList.remove('is-running')
      win.classList.add('is-error')
      name.textContent = track
      play.textContent = '▶ play'
      const d = document.createElement('div')
      d.className = 'se-dialog'
      d.setAttribute('role', 'alertdialog')
      d.innerHTML = `
        <p class="se-dialog__head label">⚠ soft error</p>
        <p class="se-dialog__msg">Can't play “${track}”.<br>Emotional latency: ${700 + ((Math.random() * 299) | 0)}ms</p>
        <div class="se-dialog__btns"><button class="label" data-a="retry" data-cursor="hover">retry</button><button class="label" data-a="ok" data-cursor="hover">ok</button></div>`
      d.addEventListener('click', e => {
        const a = e.target.closest('button')?.dataset.a
        if (!a) return
        d.remove()
        win.classList.remove('is-busy', 'is-error')
        gsap.set(bar, { scaleX: 0 })
        if (a === 'retry') fail(win)
      })
      win.querySelector('.se-win__body').append(d)
      if (!reducedMotion) gsap.from(d, { scale: 0.6, opacity: 0, duration: 0.3, ease: 'back.out(2)' })
      d.querySelector('[data-a="ok"]').focus({ preventScroll: true })
    }
    if (reducedMotion) return dialog()

    const tl = gsap.timeline({ onComplete: dialog })
    tl.fromTo(bar, { scaleX: 0 }, { scaleX: 0.87, duration: 1.1, ease: 'steps(9)' })
      .call(() => win.classList.remove('is-running'))
      .to({ t: 0 }, { t: 1, duration: 0.6, ease: 'none', onUpdate() { scramble(name, track, this.targets()[0].t) } })
      .call(() => trail(win), null, '<')
      .to(win, { x: -10, skewX: 10, duration: 0.05, ease: 'steps(1)' }, '<')
      .to(win, { x: 7, skewX: -5, duration: 0.05, ease: 'steps(1)' })
      .to(win, { x: 0, skewX: 0, duration: 0.05, ease: 'steps(1)' })
  }

  // frozen-desktop trail: outlines of the window stepping down and right, then fading
  function trail(win) {
    for (let k = 1; k <= 7; k++) {
      const g = document.createElement('div')
      g.className = 'se-ghost'
      g.style.cssText = `left:${win.offsetLeft + k * 16}px;top:${win.offsetTop + k * 16}px;width:${win.offsetWidth}px;height:${win.offsetHeight}px;z-index:${z}`
      stage.append(g)
      gsap.fromTo(g, { opacity: 0 }, { opacity: 1, duration: 0.01, delay: k * 0.05, onComplete: () => gsap.to(g, { opacity: 0, duration: 0.5, delay: 0.5, onComplete: () => g.remove() }) })
    }
    win.style.zIndex = z + 1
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
    if (pan.moved && !reducedMotion) {
      cam.tx += cam.vx * 14
      cam.ty += cam.vy * 14
      clampCam()
    }
    pan = null
    el.classList.remove('is-panning')
  }

  // clicking a photo window captures it: the window flashes and a print drops into the strip.
  // Clicking a print flies the camera back to that window.
  function capture(win) {
    const w = WINDOWS[win.dataset.i]
    const fx = document.createElement('i')
    fx.className = 'se-shutter'
    win.append(fx)
    if (reducedMotion) fx.remove()
    else gsap.fromTo(fx, { opacity: 1 }, { opacity: 0, duration: 0.55, ease: 'power2.out', onComplete: () => fx.remove() })

    const print = document.createElement('button')
    print.className = 'se-print'
    print.setAttribute('aria-label', `Go to ${w.file}`)
    print.innerHTML = `<img src="${imageUrl(w.img, 640)}" alt="">`
    print.addEventListener('click', () => {
      if (win.hidden) return
      cam.tx = innerWidth / 2 - (win.offsetLeft + win.offsetWidth / 2)
      cam.ty = innerHeight / 2 - (win.offsetTop + win.offsetHeight / 2)
      clampCam()
      win.style.zIndex = ++z
    })
    strip.append(print)
    if (strip.children.length > 6) strip.firstElementChild.remove()
    if (!reducedMotion) gsap.from(print, { y: -140, rotation: -25, opacity: 0, duration: 0.55, ease: 'back.out(1.4)' })
  }

  function frame() {
    const k = reducedMotion ? 1 : 0.14
    cam.x += (cam.tx - cam.x) * k
    cam.y += (cam.ty - cam.y) * k
    stage.style.transform = `translate3d(${cam.x}px, ${cam.y}px, 0)`
    const px = -cam.x / (W - innerWidth || 1)
    const py = -cam.y / (H - innerHeight + barH() || 1)
    setProgress((px + py) / 2)
    mapView.style.cssText = `left:${(-cam.x / W) * 100}%;top:${(-cam.y / H) * 100}%;width:${(innerWidth / W) * 100}%;height:${((innerHeight - barH()) / H) * 100}%`
  }

  function enter() {
    layout()
    cam.tx = cam.x = -(W - innerWidth) / 2
    cam.ty = cam.y = -(H - innerHeight + barH()) / 2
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

import { ERAS, byId, year } from '../data/eras.js'
import { isVisited } from '../router.js'
import { logoSVG } from './logo.js'

let bar

/** Fixed chrome over every room: home logo, visited mini-ring, room label and progress line. */
export function initHud() {
  const hud = document.createElement('header')
  hud.className = 'hud'
  hud.innerHTML = `
    <a class="hud__home" href="#ring" data-go="ring" aria-label="Back to the ring">${logoSVG({ title: 'Yves' })}</a>
    <nav class="hud__mini" aria-label="Rooms">
      <svg viewBox="0 0 60 60" aria-hidden="true"><circle class="hud__track" cx="30" cy="30" r="21" pathLength="24"/></svg>
      ${ERAS.map((e, i) => {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / ERAS.length
        return `<a class="hud__dot" href="#${e.slug}" data-go="${e.id}" data-id="${e.id}"
          style="left:${50 + 35 * Math.cos(a)}%;top:${50 + 35 * Math.sin(a)}%"
          aria-label="${e.name}"><span class="hud__tip label">${e.name}</span></a>`
      }).join('')}
    </nav>
  `
  const tag = document.createElement('p')
  tag.className = 'roomtag label'
  bar = document.createElement('div')
  bar.className = 'progress'
  bar.setAttribute('aria-hidden', 'true')
  document.body.append(hud, tag, bar)

  addEventListener('room:change', ({ detail: { id } }) => {
    hud.querySelectorAll('.hud__dot').forEach(d => {
      d.classList.toggle('is-seen', isVisited(d.dataset.id))
      d.classList.toggle('is-here', d.dataset.id === id)
      if (d.dataset.id === id) d.setAttribute('aria-current', 'page')
      else d.removeAttribute('aria-current')
    })
    if (id === 'ring') {
      tag.textContent = ''
    } else {
      const i = ERAS.findIndex(e => e.id === id)
      tag.textContent = `0${i + 1} / 0${ERAS.length} · ${byId[id].name} · ${year(byId[id])}`
    }
    setProgress(0)
  })
}

/** 0..1 progress of the current room, drawn as a thin line along the bottom edge. */
export function setProgress(p) {
  if (bar) bar.style.transform = `scaleX(${Math.min(1, Math.max(0, p))})`
}

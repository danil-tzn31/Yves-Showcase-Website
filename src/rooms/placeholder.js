import { gsap, reducedMotion } from '../lib/smooth.js'
import { byId, year } from '../data/eras.js'
import { picture } from '../lib/picture.js'
import { nextOf } from '../router.js'
import '../styles/placeholder.css'

/** Temporary room shown until that era's real room is built (phases 3 to 7). */
export function createPlaceholder(id) {
  const era = byId[id]
  const el = document.createElement('section')
  el.id = `room-${id}`
  el.className = 'ph'
  el.setAttribute('aria-label', era.name)

  const next = nextOf(id)
  const nextName = next === 'ring' ? 'the ring' : byId[next].name

  return {
    id,
    el,
    mount() {
      el.innerHTML = `
        ${picture(era.cover, { sizes: '60vw', className: 'ph__img' })}
        <h1 class="ph__title ph__title--${id}">${era.name}</h1>
        <p class="ph__meta label">${era.type} · ${year(era)} · room in progress</p>
        <nav class="ph__nav">
          <a class="btn" href="#${next === 'ring' ? 'ring' : byId[next].slug}" data-go="${next}">Next · ${nextName} →</a>
          <a class="btn btn--dot" href="#ring" data-go="ring">↺ ring</a>
        </nav>
      `
    },
    enter() {
      if (reducedMotion) return
      gsap.from(el.querySelector('.ph__title'), { yPercent: 30, opacity: 0, duration: 1, ease: 'expo.out', delay: 0.3 })
      gsap.from(el.querySelector('.ph__img'), { scale: 1.15, opacity: 0, duration: 1.4, ease: 'power3.out', delay: 0.2 })
    },
    leave() {}
  }
}

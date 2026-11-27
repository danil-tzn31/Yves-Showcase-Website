import { gsap } from '../lib/smooth.js'

/** Shared pointer position, updated for every room. */
export const pointer = { x: innerWidth / 2, y: innerHeight / 2, active: false }

addEventListener(
  'pointermove',
  e => {
    pointer.x = e.clientX
    pointer.y = e.clientY
    pointer.active = true
  },
  { passive: true }
)
document.addEventListener('pointerleave', () => (pointer.active = false))

/**
 * Dotted ring cursor for mouse and trackpad users. Touch devices keep the system default.
 * Rooms change its look through body[data-era] and [data-cursor] attributes in CSS.
 */
export function initCursor() {
  if (!matchMedia('(pointer: fine)').matches) return

  const el = document.createElement('div')
  el.className = 'cursor'
  el.setAttribute('aria-hidden', 'true')
  document.body.append(el)
  document.documentElement.classList.add('has-cursor')

  const toX = gsap.quickTo(el, 'x', { duration: 0.18, ease: 'power3.out' })
  const toY = gsap.quickTo(el, 'y', { duration: 0.18, ease: 'power3.out' })

  addEventListener('pointermove', e => {
    toX(e.clientX)
    toY(e.clientY)
  })
  document.addEventListener('pointerover', e => {
    const hot = e.target.closest('a, button, [data-cursor]')
    el.dataset.state = hot?.dataset.cursor || (hot ? 'hover' : '')
  })
  document.addEventListener('pointerdown', () => el.classList.add('is-down'))
  document.addEventListener('pointerup', () => el.classList.remove('is-down'))
}

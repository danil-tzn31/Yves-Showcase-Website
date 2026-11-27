import { gsap, reducedMotion } from '../lib/smooth.js'
import { logoSVG } from './logo.js'

/**
 * Boot screen: the four logo pieces fly in and lock together, the logo glitches once,
 * then the screen closes into a circle. Click or press any key to skip.
 * Resolves when the boot screen is gone.
 */
export function boot() {
  const el = document.getElementById('boot')
  el.innerHTML = `
    <div class="boot__logo">${logoSVG({ title: '' })}</div>
    <p class="boot__load label">loading yves <span class="boot__dots">. . .</span></p>
  `
  const pieces = el.querySelectorAll('.logo__piece')
  const logo = el.querySelector('.boot__logo')

  return new Promise(resolve => {
    let done = false
    const finish = () => {
      if (done) return
      done = true
      tl.kill()
      gsap.set(pieces, { clearProps: 'transform,opacity' })
      gsap.to(el, {
        clipPath: 'circle(0% at 50% 50%)',
        duration: reducedMotion ? 0.2 : 0.9,
        ease: 'power3.inOut',
        onComplete: () => {
          el.remove()
          resolve()
        }
      })
      removeEventListener('keydown', finish)
    }

    const tl = gsap.timeline({ paused: true, onComplete: finish })
    if (!reducedMotion) {
      tl.from(pieces, {
        x: () => gsap.utils.random(-260, 260),
        y: () => gsap.utils.random(-180, 180),
        rotation: () => gsap.utils.random(-90, 90),
        opacity: 0,
        duration: 0.9,
        ease: 'expo.out',
        stagger: 0.09,
        transformOrigin: '50% 50%'
      })
        .to(logo, { x: -10, skewX: 12, duration: 0.05, ease: 'steps(1)' }, '+=0.15')
        .to(logo, { x: 8, skewX: -6, filter: 'drop-shadow(-6px 0 #e2312a) drop-shadow(6px 0 #3e8fd0)', duration: 0.05, ease: 'steps(1)' })
        .to(logo, { x: 0, skewX: 0, filter: 'none', duration: 0.05, ease: 'steps(1)' })
        .to({}, { duration: 0.35 })
    } else {
      tl.to({}, { duration: 0.15 })
    }

    el.addEventListener('click', finish)
    addEventListener('keydown', finish)
    document.fonts.ready.then(() => tl.play())
  })
}

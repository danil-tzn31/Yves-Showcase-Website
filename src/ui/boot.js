import { gsap, reducedMotion } from '../lib/smooth.js'
import { logoSVG } from './logo.js'

/**
 * Boot screen: the four logo pieces fly in and lock together right where the ring's own logo sits.
 * Then the paper behind it fades away and the ring grows in around the logo, which never moves:
 * the boot logo simply becomes the homepage logo. Click or press any key to skip ahead.
 * Resolves when the boot screen is gone.
 */
export function boot() {
  const el = document.getElementById('boot')
  el.innerHTML = `<div class="boot__paper"></div><div class="boot__logo">${logoSVG({ title: '' })}</div>`
  const paper = el.querySelector('.boot__paper')
  const logo = el.querySelector('.boot__logo')
  const pieces = el.querySelectorAll('.logo__piece')

  // when the site opens on the ring, line the boot logo up exactly over the ring's logo
  const ring = document.getElementById('ring')
  const onRing = ring && !ring.hidden
  const target = onRing && ring.querySelector('.ring__logo')
  let last = ''
  const place = () => {
    if (!target) return
    const r = target.getBoundingClientRect()
    const key = `${r.left}|${r.top}|${r.width}|${r.height}`
    if (key === last) return
    last = key
    Object.assign(logo.style, { position: 'absolute', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` })
  }
  // the ring's layout can still settle after boot starts (fonts, the year label filling in), so keep re-pinning every frame
  place()
  gsap.ticker.add(place)

  // everything around the logo waits behind the paper, then grows in
  const parts = onRing ? {
    bg: ring.querySelectorAll('.ring__bg'),
    ghost: ring.querySelectorAll('.ring__ghost'),
    line: ring.querySelectorAll('.ring__line'),
    portals: ring.querySelectorAll('.portal__link'),
    small: ring.querySelectorAll('.ring__year, .ring__hint')
  } : null
  const all = parts ? Object.values(parts).flatMap(n => [...n]) : []
  gsap.set(all, { opacity: 0 })

  return new Promise(resolve => {
    let done = false
    const finish = () => {
      if (done) return
      done = true
      intro.kill()
      removeEventListener('keydown', finish)
      gsap.set(pieces, { clearProps: 'transform,opacity' })
      const out = gsap.timeline({
        onComplete: () => {
          gsap.ticker.remove(place)
          gsap.set(all, { clearProps: 'opacity,transform' })
          el.remove()
          resolve()
        }
      })
      if (reducedMotion || !parts) {
        out.to(el, { opacity: 0, duration: reducedMotion ? 0.2 : 0.5, ease: 'power2.out' })
        out.set(all, { opacity: 1 }, 0)
        return
      }
      // the paper melts away to the photo behind, the ring draws itself around the logo
      out.to(paper, { opacity: 0, duration: 0.9, ease: 'power2.inOut' }, 0)
        .fromTo(parts.bg, { opacity: 0, scale: 1.06 }, { opacity: 1, scale: 1, duration: 1.4, ease: 'power2.out' }, 0)
        .fromTo(parts.line, { opacity: 0, scale: 0.86, rotation: -40 }, { opacity: 1, scale: 1, rotation: 0, duration: 1.1, ease: 'expo.out' }, 0.15)
        .fromTo(parts.portals, { opacity: 0, scale: 0 }, { opacity: 1, scale: 1, duration: 0.8, ease: 'back.out(1.6)', stagger: 0.07 }, 0.35)
        .fromTo(parts.ghost, { opacity: 0, yPercent: 8 }, { opacity: 1, yPercent: 0, duration: 0.9, ease: 'power3.out' }, 0.45)
        .fromTo(parts.small, { opacity: 0 }, { opacity: 1, duration: 0.5 }, 0.8)
    }

    // the pieces fly in from all sides and lock into the logo
    const intro = gsap.timeline({ paused: true, onComplete: finish })
    if (!reducedMotion) {
      intro.from(pieces, {
        x: () => gsap.utils.random(-260, 260),
        y: () => gsap.utils.random(-180, 180),
        rotation: () => gsap.utils.random(-90, 90),
        opacity: 0,
        duration: 0.9,
        ease: 'expo.out',
        stagger: 0.09,
        transformOrigin: '50% 50%'
      })
        // a soft click as they lock
        .to(logo, { scale: 1.04, duration: 0.12, ease: 'power2.out' }, '-=0.25')
        .to(logo, { scale: 1, duration: 0.3, ease: 'power2.inOut' })
        .to({}, { duration: 0.2 })
    } else {
      intro.to({}, { duration: 0.15 })
    }

    el.addEventListener('click', finish)
    addEventListener('keydown', finish)
    document.fonts.ready.then(() => { place(); intro.play() })
  })
}

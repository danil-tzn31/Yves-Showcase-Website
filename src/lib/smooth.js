import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Smooth scrolling for a room. Each room gets its own Lenis instance because
 * rooms scroll on different axes (vertical, horizontal, or not at all).
 */
export function createSmooth({ wrapper, content, orientation = 'vertical' } = {}) {
  const lenis = new Lenis({
    wrapper: wrapper ?? window,
    content: content ?? document.documentElement,
    orientation,
    gestureOrientation: orientation === 'horizontal' ? 'both' : 'vertical',
    smoothWheel: !reducedMotion,
    lerp: 0.09,
    wheelMultiplier: 1
  })

  lenis.on('scroll', ScrollTrigger.update)
  const tick = time => lenis.raf(time * 1000)
  gsap.ticker.add(tick)

  return {
    lenis,
    destroy() {
      gsap.ticker.remove(tick)
      lenis.destroy()
    }
  }
}

gsap.ticker.lagSmoothing(0)

export { gsap, ScrollTrigger }

import images from '../data/images.json'

const BASE = import.meta.env.BASE_URL

/**
 * Responsive <picture> markup for a photo from the manifest.
 * picture('Loop2', { sizes: '40vw', alt: '', className: 'card' })
 */
export function picture(name, { sizes = '100vw', alt = '', className = '', loading = 'lazy' } = {}) {
  const img = images[name]
  if (!img) throw new Error(`Unknown image: ${name}`)
  const src = (w, ext) => `${BASE}img/${img.era}/${name}-${w}.${ext}`
  const set = ext => img.widths.map(w => `${src(w, ext)} ${w}w`).join(', ')
  const mid = img.widths[Math.min(1, img.widths.length - 1)]

  return `<picture class="${className}" style="--ratio:${img.ratio};background:${img.color}">
    <source type="image/avif" srcset="${set('avif')}" sizes="${sizes}">
    <source type="image/webp" srcset="${set('webp')}" sizes="${sizes}">
    <img src="${src(mid, 'webp')}" alt="${alt}" loading="${loading}" decoding="async">
  </picture>`
}

/** Largest URL for a photo, for canvas or SVG <image> use. */
export const imageUrl = (name, width = 1280) => {
  const img = images[name]
  const w = img.widths.reduce((best, x) => (Math.abs(x - width) < Math.abs(best - width) ? x : best))
  return `${BASE}img/${img.era}/${name}-${w}.webp`
}

const cache = new Map()

function load(src) {
  if (!cache.has(src)) {
    cache.set(
      src,
      new Promise((resolve, reject) => {
        const img = new Image()
        img.decoding = 'async'
        img.onload = () => resolve(img)
        img.onerror = reject
        img.src = src
      })
    )
  }
  return cache.get(src)
}

/**
 * Paint a halftone version of an image into a canvas, cover-fitted to the canvas's CSS box.
 * Dark areas become large ink dots on paper, like the I Did booklet.
 */
export async function paintHalftone(canvas, src, { cell = 9, ink = '#e1251b', paper = '#fafaf7', lo = 0.1, hi = 0.7 } = {}) {
  const img = await load(src)
  const { width: cw, height: ch } = canvas.getBoundingClientRect()
  if (!cw || !ch) return
  const dpr = Math.min(devicePixelRatio || 1, 2)
  canvas.width = Math.round(cw * dpr)
  canvas.height = Math.round(ch * dpr)

  // sample the image at one pixel per cell
  const cols = Math.ceil(cw / cell)
  const rows = Math.ceil(ch / cell)
  const sample = document.createElement('canvas')
  sample.width = cols
  sample.height = rows
  const sctx = sample.getContext('2d', { willReadFrequently: true })
  const scale = Math.max(cols / img.naturalWidth, rows / img.naturalHeight)
  const sw = img.naturalWidth * scale
  const sh = img.naturalHeight * scale
  sctx.drawImage(img, (cols - sw) / 2, (rows - sh) / 2, sw, sh)
  const data = sctx.getImageData(0, 0, cols, rows).data

  const ctx = canvas.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, cw, ch)
  ctx.fillStyle = ink
  // printed like the I Did booklet: hair and clothes go dense, skin stays mostly paper with a few fine dots.
  // darkness below lo prints nothing, above hi the dots run together into solid ink
  const maxR = cell * 0.74
  const tone = t => {
    const k = Math.min(1, Math.max(0, (t - lo) / (hi - lo)))
    return k * k * (3 - 2 * k)
  }
  ctx.beginPath()
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4
      // darkness mixes luminance with the brightest channel, so black hair and clothes print dense
      // while saturated colour (a blue sky, a red top) lands in the middle instead of going solid
      const lum = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255
      const val = Math.max(data[i], data[i + 1], data[i + 2]) / 255
      const r = tone(1 - (lum + val) / 2) * maxR
      if (r < 0.4) continue
      const cx = x * cell + cell / 2
      const cy = y * cell + cell / 2
      ctx.moveTo(cx + r, cy)
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
    }
  }
  ctx.fill()
}

const sprites = new Map()

/**
 * Halftone a transparent cutout (the I Did flowers) into a pop-art sticker:
 * a paper silhouette with ink dots (kept inside it), an ink outline and offset shadow; dots sized by how dark the photo is.
 * Painted once per src + ink and returned as an object URL for plain <img> use.
 */
export function halftoneSprite(src, { size = 480, cell = 13, ink = '#e1251b', paper = '#fafaf7', shadow = '#0b0b0b' } = {}) {
  const key = `${src}|${size}|${cell}|${ink}`
  if (!sprites.has(key)) sprites.set(key, load(src).then(img => paintSprite(img, { size, cell, ink, paper, shadow })))
  return sprites.get(key)
}

function paintSprite(img, { size, cell, ink, paper, shadow }) {
  const pad = Math.round(size * 0.05)
  const s = size - pad * 2
  const k = Math.min(s / img.naturalWidth, s / img.naturalHeight)
  const w = img.naturalWidth * k
  const h = img.naturalHeight * k
  const ox = (size - w) / 2 - pad / 3
  const oy = (size - h) / 2 - pad / 3

  // silhouette in a given colour
  const mask = document.createElement('canvas')
  mask.width = mask.height = size
  const m = mask.getContext('2d')
  const shape = (color, dx, dy) => {
    m.globalCompositeOperation = 'source-over'
    m.clearRect(0, 0, size, size)
    m.drawImage(img, ox + dx, oy + dy, w, h)
    m.globalCompositeOperation = 'source-in'
    m.fillStyle = color
    m.fillRect(0, 0, size, size)
    return mask
  }

  const out = document.createElement('canvas')
  out.width = out.height = size
  const o = out.getContext('2d')
  o.drawImage(shape(paper, 0, 0), 0, 0)

  // dots: one sample per cell, radius from darkness, kept inside the silhouette
  const cols = Math.ceil(size / cell)
  const sample = document.createElement('canvas')
  sample.width = sample.height = cols
  const sc = sample.getContext('2d', { willReadFrequently: true })
  sc.drawImage(img, ox / cell, oy / cell, w / cell, h / cell)
  const d = sc.getImageData(0, 0, cols, cols).data
  o.globalCompositeOperation = 'source-atop'
  o.fillStyle = ink
  o.beginPath()
  const maxR = cell * 0.68
  for (let y = 0; y < cols; y++) {
    for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4
      const a = d[i + 3] / 255
      if (a < 0.5) continue
      const lum = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255
      // light petals still get a small dot so white flowers read on white paper
      const r = (0.3 + 0.7 * Math.pow(1 - lum, 0.75)) * maxR
      const cx = x * cell + cell / 2
      const cy = y * cell + cell / 2
      o.moveTo(cx + r, cy)
      o.arc(cx, cy, r, 0, Math.PI * 2)
    }
  }
  o.fill()
  // thin ink outline from the silhouette edge, then the offset shadow underneath
  o.globalCompositeOperation = 'destination-over'
  for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) o.drawImage(shape(shadow, dx, dy), 0, 0)
  o.drawImage(shape(shadow, pad * 0.6, pad * 0.6), 0, 0)
  return new Promise(res => out.toBlob(b => res(URL.createObjectURL(b)), 'image/png'))
}

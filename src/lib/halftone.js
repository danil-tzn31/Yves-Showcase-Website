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
export async function paintHalftone(canvas, src, { cell = 9, ink = '#e1251b', paper = '#fafaf7', gamma = 0.85 } = {}) {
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
  const maxR = cell * 0.72
  ctx.beginPath()
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4
      const lum = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114) / 255
      const r = Math.pow(1 - lum, gamma) * maxR
      if (r < 0.4) continue
      const cx = x * cell + cell / 2
      const cy = y * cell + cell / 2
      ctx.moveTo(cx + r, cy)
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
    }
  }
  ctx.fill()
}

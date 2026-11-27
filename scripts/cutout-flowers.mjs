// Flowers → 400px transparent WebPs in public/img/flowers. JPGs on white get the background flood-filled away.
import sharp from 'sharp'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'

const SRC = process.env.SRC || 'yves media resources'
const OUT = 'public/img/flowers'
const files = readdirSync(SRC).filter(f => /^flower\d+\.(jpe?g|png)$/i.test(f))

for (const f of files) {
  const { data, info } = await sharp(join(SRC, f)).resize(400, 400, { fit: 'inside' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const { width: w, height: h } = info
  // flood fill near-white from the edges (only matters for images without real transparency)
  const seen = new Uint8Array(w * h)
  const stack = []
  for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x)
  for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1)
  while (stack.length) {
    const p = stack.pop()
    if (seen[p]) continue
    seen[p] = 1
    const i = p * 4
    if (data[i + 3] < 10) { /* already clear */ } else if (Math.min(data[i], data[i + 1], data[i + 2]) > 238) data[i + 3] = 0
    else continue
    const x = p % w
    if (x > 0) stack.push(p - 1)
    if (x < w - 1) stack.push(p + 1)
    if (p >= w) stack.push(p - w)
    if (p < w * (h - 1)) stack.push(p + w)
  }
  // hard alpha: drops faint stock-photo watermarks and soft halos
  for (let i = 3; i < data.length; i += 4) data[i] = data[i] < 160 ? 0 : 255
  const name = f.toLowerCase().replace(/\.(jpe?g|png)$/, '.webp')
  await sharp(data, { raw: { width: w, height: h, channels: 4 } }).trim().webp({ quality: 82, alphaQuality: 90 }).toFile(join(OUT, name))
  console.log(name)
}

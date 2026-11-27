// Turns the original photos into AVIF + WebP at a few widths and writes a manifest.
// Usage: npm run images   (SRC=/path/to/photos npm run images to override the source folder)
import { readdir, mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const SRC = process.env.SRC || 'yves media resources'
const OUT = 'public/img'
const WIDTHS = [640, 1280, 2048]
const ERA_OF = { Loop: 'loop', Idid: 'idid', SoftError: 'soft', Nail: 'nail', CandA: 'cna' }

const files = (await readdir(SRC)).filter(f => /^(Loop|Idid|SoftError|Nail|CandA)\d+\.jpe?g$/i.test(f)).sort()
const manifest = {}

for (const file of files) {
  const name = file.replace(/\.jpe?g$/i, '')
  const era = ERA_OF[name.replace(/\d+$/, '')]
  const dir = path.join(OUT, era)
  await mkdir(dir, { recursive: true })

  const img = sharp(path.join(SRC, file)).rotate()
  const { width, height } = await img.metadata()
  const widths = WIDTHS.filter(w => w < width).concat(width < WIDTHS.at(-1) ? [width] : []).filter((w, i, a) => a.indexOf(w) === i)

  for (const w of widths) {
    const base = img.clone().resize({ width: w })
    await base.clone().avif({ quality: 50, effort: 3 }).toFile(path.join(dir, `${name}-${w}.avif`))
    await base.clone().webp({ quality: 74 }).toFile(path.join(dir, `${name}-${w}.webp`))
  }

  const [r, g, b] = (await img.clone().resize(1, 1).raw().toBuffer())
  manifest[name] = {
    era,
    ratio: +(width / height).toFixed(4),
    widths,
    color: `#${[r, g, b].map(v => v.toString(16).padStart(2, '0')).join('')}`
  }
  console.log(`${name}: ${widths.join(', ')}`)
}

await writeFile('src/data/images.json', JSON.stringify(manifest, null, 2) + '\n')
console.log(`\n${files.length} photos -> ${OUT}`)

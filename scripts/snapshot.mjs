import { createCanvas, GlobalFonts, loadImage, Path2D } from '@napi-rs/canvas'
import { writeFile, mkdir } from 'node:fs/promises'
import { WIDTH, HEIGHT } from '../src/model.js'
import { style } from '../src/paint.js'
globalThis.Path2D = Path2D
for (const [family, file] of Object.entries({
  Luckiest: 'LuckiestGuy-Regular', Lilita: 'LilitaOne-Regular', BarlowCondensed: 'BarlowCondensed-ExtraBold', Barlow: 'Barlow-Bold',
})) GlobalFonts.registerFromPath('assets/' + file + '.ttf', family)
const assets = {}
for (const key of ['title', 'chapter1', 'chapter2', 'chapter3', 'chapter4']) {
  assets[key] = await loadImage('assets/' + key + '.webp')
}
await mkdir('artifacts', { recursive: true })
const canvas = createCanvas(WIDTH, HEIGHT)
const ctx = style(canvas.getContext('2d'))
async function save(name) { await writeFile('artifacts/' + name + '.png', canvas.toBuffer('image/png')) }
export { assets, canvas, ctx, save, createCanvas }

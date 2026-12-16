import { randomSeed } from './model.js'

export const INK = '#101b33', BLACK = '#081128', IVORY = '#fff6db', WHITE = '#fffdf1', SUN = '#ffdb3b', GOLD = '#ffac28', RED = '#ff593d', SKY = '#3bcbef', MINT = '#46e4ba', MUTED = '#8090a9'
export const HEAD = 'Luckiest', ROUND = 'Lilita', COND = 'BarlowCondensed', BODY = 'Barlow'
const paths = new Map()
export function path(str) {
  if (!paths.has(str)) paths.set(str, new Path2D(str))
  return paths.get(str)
}
export function paint(g, fill, stroke, weight = 3, p = null) {
  if (fill) { g.fillStyle = fill; p ? g.fill(p) : g.fill() }
  if (stroke && weight) { g.strokeStyle = stroke; g.lineWidth = weight; p ? g.stroke(p) : g.stroke() }
}
export function draw(g, data, fill, stroke, weight) {
  paint(g, fill, stroke, weight, path(data))
}
export function box(g, x, y, w, h, fill, stroke, weight = 3, radius = 0) {
  if (!stroke && !radius) { g.fillStyle = fill; g.fillRect(x, y, w, h); return }
  g.beginPath()
  if (radius) g.roundRect(x, y, w, h, radius)
  else g.rect(x, y, w, h)
  paint(g, fill, stroke, weight)
}
export function oval(g, x, y, rx, ry, fill, stroke, weight = 3, rot = 0) {
  g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2)
  paint(g, fill, stroke, weight)
}
export function dot(g, x, y, r, fill, stroke, weight = 3) { oval(g, x, y, r, r, fill, stroke, weight) }
export function line(g, pts, color, weight = 3) {
  g.beginPath()
  g.moveTo(pts[0], pts[1])
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1])
  paint(g, null, color, weight)
}
export function poly(g, pts, fill, stroke, weight = 3) {
  g.beginPath()
  g.moveTo(pts[0], pts[1])
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1])
  g.closePath()
  paint(g, fill, stroke, weight)
}
export function grad(g, x, y, x1, y1, ...colors) {
  const lg = g.createLinearGradient(x, y, x1, y1)
  colors.forEach((col, i) => lg.addColorStop(i / (colors.length - 1), col))
  return lg
}
export function fitImage(g, img, x, y, w, h, u = 0.5, v = 0.5) {
  if (!img) return
  const zoom = Math.max(w / img.width, h / img.height), dw = w / zoom, dh = h / zoom
  g.drawImage(img, (img.width - dw) * u, (img.height - dh) * v, dw, dh, x, y, w, h)
}
export function font(g, size, face = COND) { g.font = size + 'px "' + face + '", sans-serif' }
export function measure(g, str, size, face = COND) { font(g, size, face); return g.measureText(str).width }
export function text(g, str, x, y, size, fill, face = COND, align = 'center', stroke = null, weight = 0, max = 3000) {
  font(g, size, face)
  g.textAlign = align
  g.textBaseline = 'middle'
  if (face === HEAD) y += size * 0.075
  if (stroke && weight) { g.lineWidth = weight; g.strokeStyle = stroke; g.strokeText(str, x, y, max) }
  g.fillStyle = fill
  g.fillText(str, x, y, max)
}
export function paragraph(g, str, x, y, width, size, height, fill, face = BODY, align = 'left') {
  font(g, size, face)
  let row = ''
  for (const word of str.split(' ')) {
    const next = row ? row + ' ' + word : word
    if (g.measureText(next).width > width && row) {
      text(g, row, x, y, size, fill, face, align); y += height; row = word
    } else row = next
  }
  if (row) text(g, row, x, y, size, fill, face, align)
  return y + height
}
export function burst(g, x, y, w, h, n, fill, stroke, weight = 3, spikey = 0.72) {
  g.beginPath()
  for (let i = 0; i < n * 2; i++) {
    const a = i * Math.PI / n
    const r = i % 2 === 0 ? 1 + Math.cos(i * 42.31) * 0.071 : spikey + Math.cos(i * 5.17) * 0.055
    g.lineTo(x + Math.cos(a) * r * w, y + Math.sin(a) * r * h)
  }
  g.closePath(); paint(g, fill, stroke, weight)
}
export function sparkle(g, x, y, r, color = WHITE) {
  g.save(); g.translate(x, y); g.scale(r / 18, r / 18)
  draw(g, 'M0 -21 Q1 -1 16 0 Q1 1 0 21 Q-1 1 -16 0 Q-1 -1 0 -21Z', color)
  g.restore()
}
// Print texture is generated once and baked into cached layers.
export function dots(g, x, y, w, h, gap, r, fill, fade = 0) {
  g.fillStyle = fill
  g.beginPath()
  for (let j = 0; j < h; j += gap) {
    const radius = r * (fade ? (fade < 0 ? 1 - j / h : j / h) : 1)
    if (radius < 0.26) continue
    for (let i = (j / gap & 1) * gap * 0.5; i < w; i += gap) {
      g.moveTo(x + i + radius, y + j)
      g.arc(x + i, y + j, radius, 0, 2 * Math.PI)
    }
  }
  g.fill()
}
export function grain(g, w, h, n = 19000, seed = 43) {
  const rng = randomSeed(seed)
  for (let j = 0; j < n; j++) {
    g.fillStyle = j % 3 ? '#07143610' : '#fffad82e'
    g.fillRect(rng() * w, rng() * h, 0.6 + rng() * 1.8, 0.6 + rng() * 1.2)
  }
}
export function style(g) {
  g.lineJoin = 'round'
  g.lineCap = 'round'
  g.imageSmoothingEnabled = true
  return g
}

export function glyph(g, name, x, y, r, c = INK) {
  g.save(); g.translate(x, y); g.scale(r / 20, r / 20)
  switch (name) {
    case 'back': draw(g, 'M16 -3H-5L2 -10L-3 -15L-18 0L-3 15L2 10L-5 3H16Z', c); break
    case 'close': line(g, [-11, -11, 11, 11], c, 6); line(g, [-11, 11, 11, -11], c, 6); break
    case 'arrow': draw(g, 'M-16 -4H3L-2 -10L3 -15L18 0L3 15L-2 10L3 4H-16Z', c); break
    case 'play': draw(g, 'M-11 -16 L15 0 L-11 16Z', c, c, 3); break
    case 'pause': box(g, -12, -14, 8, 28, c, null, 0, 2); box(g, 4, -14, 8, 28, c, null, 0, 2); break
    case 'sound':
    case 'mute':
      draw(g, 'M-17 -6H-10L0 -15V15L-10 6H-17Z', c, c, 2)
      if (name === 'sound') draw(g, 'M6 -7Q13 0 6 7 M11 -13Q24 0 11 13', null, c, 3.5)
      else draw(g, 'M7 -6L17 6 M17 -6L7 6', null, c, 4)
      break
    case 'fullscreen':
      draw(g, 'M-6 -14H-15V-5 M6 -14H15V-5 M-6 14H-15V5 M6 14H15V5', null, c, 4.5); break
    case 'help': text(g, '?', 0, -0.5, 37, c, ROUND); break
    case 'check': line(g, [-14, 0, -4, 10, 14, -11], c, 6.5); break
    case 'left': draw(g, 'M6 -14L-9 0L6 14', null, c, 7); break
    case 'right': draw(g, 'M-6 -14L9 0L-6 14', null, c, 7); break
    case 'up': draw(g, 'M-13 6L0 -8L13 6', null, c, 7); break
    case 'jump': draw(g, 'M-16 13 Q-15 -27 13 0 M2 2L15 5L18 -8', null, c, 5); break
    case 'wind': draw(g, 'M-15 -5H0 C12 -5 9 -18 1 -14 M-20 1H13C22 1 22 -12 15 -10 M-12 8H5C15 8 11 18 5 15', null, c, 4); break
    case 'heart': draw(g, 'M0 16 C-38 -10 -9 -22 0 -11 C9 -22 38 -10 0 16Z', c); break
    case 'clock': dot(g, 0, 1, 14, null, c, 4); line(g, [0, -7, 0, 1, 6, 5], c, 3.8); break
    case 'trophy':
      draw(g, 'M-14 -14H14 V-6 Q14 5 3 8V13H11V17H-11V13H-3V8Q-14 5 -14 -6Z', c)
      draw(g, 'M-13 -10H-19 Q-20 2 -10 2 M13 -10H19 Q20 2 10 2', null, c, 3); break
    case 'retry': draw(g, 'M-11 -6 A13 13 0 1 1 -12 6 M-14 -15L-13 -3L-2 -4', null, c, 5); break
    case 'lock': box(g, -13, -2, 26, 19, c, null, 0, 4); draw(g, 'M-8 -3V-8A8 8 0 0 1 8 -8V-3', null, c, 5); break
    case 'menu': for (let i = -1; i < 2; i++) box(g, -14, i * 10 - 2, 28, 4, c); break
  }
  g.restore()
}

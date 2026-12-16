import { ARENAS, WIDTH as W, HEIGHT as H, clamp, randomSeed, lotTop } from './model.js'
import { BLACK, WHITE, IVORY, INK, SUN, SKY, GOLD, MINT, RED, ROUND, HEAD, COND, box, poly, line, dot, dots, oval, draw, grad, paint, text, grain, sparkle, style } from './paint.js'

export const MOODS = [
  {
    sky: ['#04b5c3', '#60e1d7', '#ffedb7'], sun: '#ffef9f', cloud: '#fff6db', shade: '#9ae6dd',
    far: '#92d9cb', farSun: '#ddf4d0', mid: '#57b7b7', midSun: '#fff1be', window: '#29969e', glow: '#e1ffa9',
    ripples: ['#a7fff5', '#16ccd2', '#008b9e', '#006883'], foam: '#fffbea',
    base: '#267489', wall: '#398993', trim: '#ffd26d', ledge: '#ffdb91', plaster: '#ffefd0', bevel: '#bf7354',
    palm: '#13756e', front: '#67ba58', glass: '#15506d', lit: '#99f3de', shadow: '#11536c',
  },
  {
    sky: ['#eb5281', '#ff9067', '#fff198'], sun: '#fff8c4', cloud: '#ffdeb0', shade: '#f68878',
    far: '#f99b7d', farSun: '#ffc787', mid: '#a35477', midSun: '#fd996f', window: '#763c66', glow: '#ffc461',
    ripples: ['#fff0c1', '#ff967e', '#9d4b8c', '#512f69'], foam: '#fffadd',
    base: '#944464', wall: '#d86762', trim: '#ffd474', ledge: '#ffa951', plaster: '#ffe794', bevel: '#ac4263',
    palm: '#29445e', front: '#5eaa77', glass: '#702f5c', lit: '#ffd16e', shadow: '#6f2a59',
  },
  {
    sky: ['#151753', '#513e9f', '#dd79cc'], sun: '#9ffbed', cloud: '#7962b7', shade: '#5e49a5',
    far: '#7764b2', farSun: '#9d79c4', mid: '#373e8c', midSun: '#7a77c8', window: '#22245f', glow: '#59f8ff',
    ripples: ['#eac6ff', '#51c6e4', '#1963b5', '#253177'], foam: '#a7f9ff',
    base: '#263571', wall: '#344788', trim: '#ec74bf', ledge: '#638de8', plaster: '#8df9ff', bevel: '#e24d9d',
    palm: '#20204e', front: '#8065c4', glass: '#191c50', lit: '#68efec', shadow: '#182252',
  },
]

function cloud(g, x, y, sc, pal, seed) {
  g.save(); g.translate(x, y); g.scale(sc, sc)
  const rng = randomSeed(seed)
  // Flat-bottomed trade-wind clouds with a printed shadow along the underside.
  const clusters = []
  for (let j = 0; j < 17; j++) {
    const t = j / 16
    const radius = 15 + Math.sin(t * Math.PI) * (22 + rng() * 33)
    clusters.push({ x: (t - 0.5) * 317, y: -Math.sin(t * Math.PI) * (11 + rng() * 29) - 2, radius })
  }
  g.beginPath(); g.rect(-220, -180, 440, 190); g.clip()
  for (const q of clusters) oval(g, q.x, q.y, q.radius, q.radius * 0.89, pal.cloud)
  for (const q of clusters) oval(g, q.x - 7, q.y + 23, q.radius * 0.75, q.radius * 0.67, pal.shade)
  for (const q of clusters) {
    if (q.x < -90 || q.x > 119) continue
    oval(g, q.x + 21, q.y + 42, q.radius * 0.56, q.radius * 0.56, pal.cloud)
  }
  dots(g, -136, -12, 267, 25, 4, 1.6, pal.shade, 1)
  g.restore()
  oval(g, x - 24 * sc, y + 11 * sc, 202 * sc, 3 * sc, pal.cloud)
  oval(g, x + 141 * sc, y + 19 * sc, 91 * sc, 1.9 * sc, pal.cloud)
}

function skyline(g, index, p, rng) {
  for (let layer = 0; layer < 2; layer++) {
    const color = layer ? p.mid : p.far, face = layer ? p.midSun : p.farSun
    let x = -67
    while (x < W) {
      const w = Math.round((layer ? 48 : 25) + rng() * (layer ? 71 : 49))
      const h = Math.round(100 + rng() * (layer ? 123 : 189) + 71 * Math.abs(x / W - 0.5))
      const y = 614 - h
      box(g, x, y, w, h, color)
      box(g, x, y, w * 0.22, h, face)
      box(g, x + w * 0.15, y - 10, w * 0.5, 10, color)
      if (rng() < 0.39) line(g, [x + 20, y, x + 20, y - rng() * 76], color, 3)
      if (rng() < 0.6) {
        for (let j = 0; j < 3; j++) box(g, x + j * 7 + w * 0.32, y, 3 + rng() * 3, h * 0.74, layer ? p.window : p.mid)
      } else {
        for (let j = y + 7; j < 582; j += 9) box(g, x + 3, j, w - 4, 3, layer ? p.window : p.mid)
      }
      if (index === 2) {
        for (let j = 0; j < 28; j++) {
          const u = Math.floor(rng() * w / 8) * 8, v = Math.floor(rng() * h / 11) * 11
          box(g, x + u, y + v + 3, 3, 3, j % 3 ? '#ffb9cf' : p.glow)
        }
      }
      x += w + (rng() * 8 - 3)
    }
  }
}

function deco(g, x, y, w, p, night, rng) {
  g.save(); g.translate(Math.round(x), Math.round(y))
  const h = Math.ceil(627 - y)
  const fill = p.midSun, shadow = p.mid, stroke = p.window
  const neon = night ? '#ff86d9' : p.glow
  line(g, [0, 0, 0, -55], stroke, 2.8)
  dot(g, 0, -54, 2.5, neon)
  oval(g, 0, 3, w * 0.136, w * 0.177, fill, stroke, 2)
  box(g, -w * 0.17, 0, w * 0.34, h, fill, stroke, 2)
  box(g, -w * 0.27, 21, w * 0.54, h - 15, fill, stroke, 2)
  box(g, -w * 0.4, 51, w * 0.8, h - 51, fill, stroke, 2)
  box(g, -w * 0.5, 104, w, h - 104, fill, stroke, 2)
  poly(g, [0, 0, w * 0.16, 0, w * 0.16, 22, w * 0.26, 22, w * 0.26, 52, w * 0.39, 52, w * 0.39, 105, w * 0.49, 105, w * 0.49, h, 0, h], shadow)
  for (let j = -4; j <= 4; j++) {
    const tx = (j - 0.5) * w * 0.1
    const ty = [4, 30, 43, 74, 113][Math.abs(j)]
    box(g, tx, ty, w * 0.06, h - ty - 12, stroke)
    if (night) {
      for (let k = ty + 2; k < h; k += 9) if (rng() < 0.47) box(g, tx + 1, k, w * 0.034, 3, rng() > 0.5 ? neon : p.glow)
    } else {
      for (let k = ty + 10; k < h; k += 11) box(g, tx, k, w * 0.06, 3, j > 0 ? shadow : fill)
    }
  }
  for (const sign of [-1, 1]) {
    const xx = sign * w * 0.29
    box(g, xx - 2, 55, 4, h - 55, neon)
  }
  for (let k = 0; k < 3; k++) box(g, -w * 0.52, 126 + 6 * k, w * 1.04, 4, k ? p.mid : neon, stroke, 1)
  g.restore()
}

function sky(g, index, rng) {
  const p = MOODS[index]
  box(g, 0, 0, W, H, grad(g, 0, 0, 0, 553, ...p.sky))
  const sunX = [847, 706, 545][index], sunY = [217, 282, 181][index]
  const r = [87, 142, 79][index]
  if (index === 2) {
    for (let j = 0; j < 245; j++) {
      const x = rng() * W, y = rng() * 391
      if (j % 9) dot(g, x, y, rng() * 1.6, '#d7eaffbd')
      else sparkle(g, x, y, 2 + rng() * 4, p.sun)
    }
    for (let j = 0; j < 5; j++) {
      const x = rng() * W, y = rng() * 244
      poly(g, [x, y, x + 145, y - 48, x + 2, y + 2], '#f3eaff6c')
    }
  }
  for (let j = 1; j <= 4; j++) dot(g, sunX, sunY, r + j * 21, '#ffefb914')
  dot(g, sunX, sunY, r, p.sun)
  if (index === 1) {
    for (let j = 1; j < 7; j++) {
      const wx = 2 * r * Math.sqrt(1 - (j * 18 / r) ** 2)
      box(g, sunX - wx / 2, sunY + 18 * j, wx, j * 1.05, '#ffaf79')
    }
  } else {
    g.save()
    g.beginPath(); g.arc(sunX, sunY, r, 0, 2 * Math.PI); g.clip()
    dots(g, sunX - r, sunY, r * 2, r, 5, 1.95, index ? '#4ddfeb' : '#ffc669', 1)
    g.restore()
    if (index === 2) {
      for (let j = 0; j < 8; j++) dot(g, sunX + rng() * 70 - 33, sunY + rng() * 84 - 42, 4 + rng() * 9, '#4abbc455')
    }
  }
  const banks = [[52, 189, 1.2], [338, 268, 0.65], [595, 303, 1.13], [1062, 228, 0.72], [1393, 198, 1.54]]
  for (const [x, y, scale] of banks) cloud(g, x, y + (index === 2 ? 68 : 0), scale, p, x)
  if (index === 0) {
    cloud(g, -48, 320, 1.31, p, 5)
    cloud(g, 1314, 317, 0.99, p, 7)
  }
  for (let j = 0; j < 21; j++) {
    const x = rng() * W, y = rng() * 226 + 131
    oval(g, x, y, 17 + rng() * 65, 1.3, '#fffada73')
  }
  skyline(g, index, p, rng)
  const towers = [[67, 270, 114], [248, 315, 120], [462, 342, 84], [695, 359, 80], [765, 389, 64], [947, 306, 97], [1209, 262, 121], [1399, 340, 96]]
  for (const [x, y, size] of towers) deco(g, x, y + (index === 2 ? -32 : 0), size, p, index === 2, rng)
  box(g, 0, 280, W, 330, grad(g, 0, 294, 0, 595, '#ffffff00', index === 2 ? '#f889e852' : '#fff4bd75'))
  box(g, 0, 581, W, 229, grad(g, 0, 581, 0, 689, ...p.ripples))
  for (let j = 0; j < 483; j++) {
    const x = rng() * W, y = 581 + rng() * 104
    oval(g, x, y, 2 + rng() * 32, rng() * 1.9, j % 3 ? '#f8ffe780' : '#ffeb8590')
  }
  if (index !== 2) dots(g, 0, 0, W, 86, 7, 2, '#0f427b2e', -1)
  grain(g, W, H)
}

function palm(g, x, y, sc, p, flip = false) {
  g.save(); g.translate(x, y); g.scale(flip ? -sc : sc, sc)
  draw(g, 'M-12 0Q15 -68 -8 -129L0 -130Q33 -57 6 0Z', '#ae6c57', INK, 3)
  draw(g, 'M-1 -128Q24 -56 0 0L6 0Q34 -60 0 -130', '#623c4a')
  for (let j = 1; j < 10; j++) {
    const x1 = Math.sin(j * Math.PI / 10) * 12 - 2
    line(g, [x1 - 5, -j * 12, x1 + 6, -j * 12 + 1], INK, 1.65)
  }
  g.translate(-3, -120)
  for (const sign of [-1, 1]) {
    g.save(); g.scale(sign, 1); g.rotate(sign * 0.12)
    for (let j = -1; j < 2; j++) {
      g.save(); g.rotate(j * 0.68); g.scale(j === 0 ? 1 : 0.81, 1)
      draw(g, 'M0 0Q33 -44 79 16Q63 7 51 9L46 2L47 10L32 6L23 -2L24 5Q15 0 0 5Z', j === -1 ? p.front : p.palm, INK, 2.7)
      draw(g, 'M4 0Q28 -17 65 6Q27 -25 4 0', p.front)
      draw(g, 'M10 -4Q32 -15 59 0', null, j === -1 ? '#c1e676' : p.front, 2)
      g.restore()
    }
    g.restore()
  }
  dot(g, -3, 3, 8, '#b36d41', INK, 2.4)
  dot(g, 8, 6, 6.4, '#744458', INK, 2)
  g.restore()
}

function sign(g, x, y, w, msg, index, alt) {
  g.save(); g.translate(x, y)
  const bg = index === 2 ? '#19113d' : alt ? '#ff6a46' : '#f8cb4f'
  const color = index === 2 ? (alt ? '#78ffec' : '#ff78ce') : alt ? WHITE : INK
  box(g, -w / 2 + 3, 4, w, 39, INK, INK, 3, 3)
  box(g, -w / 2, 0, w, 39, bg, INK, 3.2, 3)
  box(g, -w / 2 + 4, 4, w - 8, 31, null, color, 1.2, 2)
  for (const n of [-1, 1]) dot(g, n * (w / 2 - 9), 19, 2, color)
  text(g, msg, 0, 18, 19.5, color, COND, 'center', null, 0, w - 28)
  g.restore()
}

function rooftop(g, arena, lot, i, rng) {
  const [a, b, y] = lot, w = b - a, p = MOODS[arena], h = H - y
  g.save(); g.translate(a, y)
  g.beginPath(); g.rect(0, 0, w, h); g.clip()
  box(g, 0, 0, w, h, grad(g, 0, 0, 0, h, p.wall, p.base, p.glass), INK, 7)
  box(g, 4, 28, w - 8, h - 29, p.shadow)
  for (let j = 14; j < w - 12; j += 37) {
    for (let k = 46; k < h; k += 65) {
      const lit = rng() < (arena === 2 ? 0.54 : 0.25)
      box(g, j, k, 28, 48, lit ? p.lit : p.glass, INK, 2.7, 2)
      poly(g, [j + 2, k + 32, j + 2, k + 10, j + 11, k + 2, j + 25, k + 2], lit ? '#ffffd29c' : '#97f7ff33')
      line(g, [j + 2, k + 44, j + 24, k + 18], lit ? '#fffaff66' : '#98f0ff2e', 2)
      box(g, j, k + 14, 28, 3, INK)
      box(g, j + 13, k, 2.5, 48, INK)
      if (lit && rng() < 0.52) {
        dot(g, j + 10, k + 36, 5, INK)
        oval(g, j + 10, k + 45, 7, 4, INK)
      }
    }
  }
  for (let j = 0; j < w; j += 37) {
    box(g, j, 31, 9, h, p.base, INK, 2.1)
    box(g, j, 31, 3, h, p.ledge)
  }
  for (let k = 0; k < 2; k++) {
    const x = k ? w - 18 : 1
    box(g, x, 20, 17, h, p.ledge, INK, 3)
    box(g, x + 7, 20, 7, h, p.bevel)
    box(g, x - 1, 47, 19, 8, p.trim, INK, 2.3)
    box(g, x - 1, 60, 19, 5, p.plaster, INK, 2)
  }
  box(g, 0, 19, w, 20, p.base, INK, 4)
  box(g, 0, 14, w, 14, p.bevel, INK, 2.9)
  box(g, 0, 0, w, 16, p.ledge, INK, 4)
  box(g, 3, 3, w - 6, 5, p.plaster)
  for (let j = 29; j < w; j += 47) {
    line(g, [j, 1, j + 2, 11, j + 5, 14], INK, 1.8)
    if (rng() < 0.43) line(g, [j + 2, 12, j - 12, 16, j - 7, 23], INK, 1.9)
    dot(g, j + 11, 21, 2, INK)
  }
  dots(g, 0, 25, w, 17, 5, 2.3, '#07143355', -1)
  sign(g, w / 2, w < 220 ? 41 : 78, Math.min(196, w - 42), ARENAS[arena].signs[i], arena, i % 2)
  g.restore()
}
function resort(g, lot, i, rng) {
  const [x0, x1] = lot, p = MOODS[1]
  function contour(d) {
    g.beginPath(); g.moveTo(x0, H)
    for (let x = x0; x < x1; x += 2) g.lineTo(x, lotTop(1, lot, x) + d)
    g.lineTo(x1, lotTop(1, lot, x1) + d); g.lineTo(x1, H); g.closePath()
  }
  g.save()
  contour(0); g.clip()
  box(g, x0, 278, x1 - x0, H - 278, grad(g, 0, 377, 0, 712, '#db835e', '#ad465d', '#60264f'))
  for (let j = 0; j < 240; j++) {
    const x = x0 + rng() * (x1 - x0), y = lotTop(1, lot, x) + rng() * 314
    const w = 3 + rng() * 27, h = 3 + rng() * 16
    poly(g, [x - w, y + h, x - w * 0.8, y, x + w * 0.4, y - h, x + w, y + h * 0.3, x + w * 0.7, y + h], j % 2 ? '#51264a48' : '#ffc36844', '#68295590', 1.8)
  }
  for (const [offset, color, width] of [[48, '#702649', 26], [35, '#f49251', 23], [21, '#ffbd58', 18], [8, '#ffe08b', 14], [2, IVORY, 6]]) {
    contour(offset); paint(g, null, color, width)
  }
  for (let j = 0; j < 57; j++) {
    const x = x0 + rng() * (x1 - x0)
    oval(g, x, lotTop(1, lot, x) + 22 + rng() * 17, 1 + rng() * 3, 1.7, '#c25d45')
  }
  contour(0); paint(g, null, INK, 8)
  const cx = (x0 + x1) / 2
  sign(g, cx, lotTop(1, lot, cx) + 82, Math.min(x1 - x0 - 20, 248), ARENAS[1].signs[i], 1, i % 2)
  g.restore()
}

function furniture(g, s) {
  const p = MOODS[s.arena]
  for (let k = 0; k < 2; k++) {
    const x0 = k ? W : 0, dir = k ? -1 : 1
    for (let j = 0; j < 2; j++) {
      const x = x0 + dir * s.map.prop[j], y = s.ground.top(x)
      if (s.arena === 2) {
        line(g, [x, y, x, y - 81], INK, 6)
        line(g, [x, y - 3, x, y - 81], p.plaster, 2)
        dot(g, x, y - 84, 5, '#ff7fbc', BLACK, 2)
        drawAntenna(g, x, y - 36, dir)
      } else palm(g, x, y + 4, j ? 0.51 : 0.84, p, !!k)
    }
    const x = x0 + dir * 36, y = s.ground.top(x)
    if (s.arena === 1) {
      line(g, [x, y, x + 5, y - 53], INK, 4)
      g.save(); g.translate(x + 5, y - 55)
      draw(g, 'M-41 0Q-5 -54 41 0Q29 -6 22 1Q0 -7 -12 1Q-32 -6 -41 0Z', RED, INK, 3)
      draw(g, 'M-12 0Q-13 -15 0 -27Q13 -21 22 0Q3 -9 -12 0Z', IVORY, INK, 2)
      g.restore()
    } else {
      box(g, x - 27, y - 32, 54, 33, p.ledge, INK, 3.2, 3)
      box(g, x - 30, y - 35, 60, 6, p.plaster, INK, 2)
      for (let i = 0; i < 3; i++) line(g, [x - 19, y - 9 - i * 6, x + 19, y - 9 - i * 6], p.glass, 3)
    }
  }
}

function drawAntenna(g, x, y, dir) {
  g.save(); g.translate(x, y); g.scale(dir, 1)
  draw(g, 'M-18 -26Q-28 14 19 6Z', '#78ebe4', INK, 3)
  draw(g, 'M-15 -21Q-16 9 12 5Z', '#85549b')
  line(g, [-6, -4, 11, -21], INK, 3)
  dot(g, 12, -22, 4, SKY, INK, 2)
  g.restore()
}

function operation(g, op) {
  const { x, y, r } = op
  if (op.type === 'bridge') {
    box(g, x - 91, y, 182, 20, SUN, INK, 3.2, 3)
    for (let j = -81; j < 84; j += 18) poly(g, [x + j - 7, y + 16, x + j + 1, y + 4, x + j + 8, y + 4, x + j, y + 16], INK)
    line(g, [x - 88, y + 2, x + 88, y + 2], IVORY, 2.2)
  } else {
    g.save()
    g.globalCompositeOperation = 'source-atop'
    dot(g, x, y, r + 10, '#8a3341')
    dot(g, x, y, r + 6, '#e58a42')
    dot(g, x, y, r + 3.5, INK)
    g.globalCompositeOperation = 'destination-out'
    dot(g, x, y, r, '#000')
    g.restore()
  }
}

function blimp(g, x, y, index) {
  g.save(); g.translate(x, y); g.rotate(-0.035)
  const msg = ['TIDE IS TRANSITORY', 'HAPPINESS™', 'SYNERGY NEVER SLEEPS'][index]
  const night = index === 2
  const color = night ? '#7e71be' : '#fff0c2', accent = night ? '#ff81c0' : '#ff714d', edge = night ? '#222550' : '#215067'
  poly(g, [-58, -7, -86, -26, -81, -6, -82, 10, -85, 23, -58, 12], accent, edge, 2.4)
  box(g, -28, 14, 41, 15, color, edge, 2.4, 3)
  for (let j = -20; j < 12; j += 9) box(g, j, 21, 5, 5, edge)
  oval(g, 0, 0, 74, 23, color, edge, 2.7)
  draw(g, 'M-70 2Q-8 22 71 3Q40 36 -48 16Z', '#2d6c8646')
  draw(g, 'M-50 -10Q0 -28 48 -11', null, WHITE, 2)
  draw(g, 'M-57 -14Q-31 0 -51 16 M56 -14Q38 3 55 14', null, accent, 4)
  text(g, msg, 3, -1.5, 13.5, night ? IVORY : edge, COND, 'center', null, 0, 89)
  g.restore()
}

export function paintWater(g, index, y, t) {
  const pal = MOODS[index]
  const wave = (base, a, speed, f, color) => {
    g.beginPath(); g.moveTo(-2, H)
    for (let x = -2; x < W + 12; x += 6) {
      const phase = t * speed
      g.lineTo(x, base + a * Math.sin(x * f + phase) + a * 0.48 * Math.sin(x * f * 2.4 - phase * 1.18))
    }
    g.lineTo(W + 2, H); g.closePath(); paint(g, color)
  }
  wave(y - 2, 4.7, 2.16, 0.046, pal.foam)
  wave(y + 4, 4, 2.2, 0.043, grad(g, 0, y, 0, y + 113, ...pal.ripples))
  wave(y + 21, 7, -1.47, 0.023, '#0d3a6e38')
  wave(y + 40, 4.7, 1.99, 0.055, '#0a326239')
  for (let i = 0; i < 122; i++) {
    const xx = ((i * 127.81 + t * (i % 2 ? 16 : -22)) % (W + 70) + W + 70) % (W + 70) - 33
    const yy = y + 13 + (i * 17 % 97) + 4 * Math.sin(t * 3.6 + i * 3)
    oval(g, xx, yy, 3 + (i % 8) * 3, i % 4 ? 1.8 : 1.1, i % 3 ? '#fffdd885' : '#b4fffbc1')
  }
  for (let j = 0; j < 7; j++) sparkle(g, ((j * 217 + 33) + 17 * Math.sin(t + j)), y + 13 + j % 3 * 6, 4.2 + 3.5 * Math.sin(t * 4.2 + j * 34), pal.foam)
}

export class Scene {
  constructor(makeCanvas, s) {
    this.index = s.arena
    this.back = makeCanvas(W, H)
    this.front = makeCanvas(W, H)
    this.ops = 0
    const bg = style(this.back.getContext('2d')), fg = style(this.front.getContext('2d'))
    const rng = randomSeed(17406 + s.arena * 15)
    sky(bg, s.arena, rng)
    furniture(fg, s)
    for (let i = 0; i < s.map.lots.length; i++) {
      const lot = s.map.lots[i]
      if (s.arena === 1) resort(fg, lot, i, rng)
      else rooftop(fg, s.arena, lot, i, rng)
    }
    fg.save(); fg.globalCompositeOperation = 'source-atop'; grain(fg, W, H, 24800); fg.restore()
  }

  draw(g, s, t) {
    g.drawImage(this.back, 0, 0)
    blimp(g, ((357 + t * 11.6) % (W + 236)) - 118, 167 + Math.sin(t * 0.62) * 6, s.arena)
    for (let j = 0; j < 8; j++) {
      const x = (1132 - (t * 27) % (W + 310) - j * 26 + W + 310) % (W + 310) - 90
      const y = 166 + Math.sin(t + j * 0.51) * 6 + (j % 3) * 14 + j * 4
      const v = Math.sin(t * 4.11 + j * 1.6) * 3
      line(g, [x - 6, y - 2 - v, x, y + 2, x + 7, y - 2 - v], s.arena === 2 ? '#fff9da99' : '#0f435582', 1.8)
    }
    if (this.ops < s.ground.ops.length) {
      const fg = this.front.getContext('2d')
      while (this.ops < s.ground.ops.length) operation(fg, s.ground.ops[this.ops++])
    }
    g.drawImage(this.front, 0, 0)
  }
}

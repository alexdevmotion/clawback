import { TEAMS } from './model.js'
import { BLACK, IVORY, WHITE, SUN, GOLD, RED, MINT, INK, box, dot, draw, line, oval, poly, sparkle, text } from './paint.js'

function claw(g, team, watch, open) {
  const { color, light, edge } = team
  if (watch) {
    box(g, -10, -5, 15, 17, GOLD, BLACK, 2.4, 3)
    line(g, [-5, -4, -6, 9], SUN, 2)
    dot(g, 0, 5, 6, WHITE, BLACK, 1.8)
    line(g, [0, 1, 0, 5, 3, 5], BLACK, 1.5)
  }
  g.save()
  g.rotate(-open * 0.3)
  draw(g, 'M-4 -1C-11 -7 -12 -15 -19 -15Q-27 -2 -12 4Q-4 7 0 2Z', color, BLACK, 2.7)
  draw(g, 'M-19 -14Q-20 1 -6 3 Q-19 2 -19 -14', edge)
  g.restore()
  g.save()
  g.rotate(open * 0.23)
  draw(g, 'M-8 1Q-13 -2 -10 -10L-7 -8L-5 -13L-2 -12Q-2 -21 -16 -22C-6 -33 17 -24 14 -8Q12 6 -8 1Z', color, BLACK, 3.2)
  draw(g, 'M12 -19C17 -8 4 2 -9 -1Q10 7 14 -11Z', edge)
  draw(g, 'M-13 -23Q-1 -31 9 -21Q-1 -26 -13 -23Z', light)
  oval(g, 5, -22, 4, 1.6, WHITE, null, 0, 0.38)
  line(g, [11, -18, 12, -16], WHITE, 1.8)
  for (let j = 0; j < 5; j++) dot(g, 2 + j * 2, -4 - (j * j * 0.32), 0.7, edge)
  g.restore()
}

// Local coordinates are relative to the contact point of the last pair of feet.
// Each pose is made from the same articulated pieces at avatar and play scale.
export function crab(g, c, x, y, scale = 1, time = 0, opt = {}) {
  const side = c.side || 0, id = c.id || 0, team = TEAMS[side]
  const { color, light, edge } = team
  const phase = time * 3.15 + id * 1.67
  const hurt = c.hurt > 0.05 || opt.hurt
  const happy = c.joy > 0.1 || opt.happy
  const blink = !happy && !hurt && !opt.avatar && (time + id * 0.83) % 4.65 < 0.102
  const walking = opt.walking || 0
  const bob = Math.sin(phase) * 1.2 + (walking ? Math.abs(Math.sin(c.walk * 0.18)) * 3 : 0)
  const air = c.floor === false
  const dir = c.face || 1
  const crouch = c.settle < 0.16 ? Math.sin(c.settle / 0.16 * Math.PI) * 0.16 : 0
  g.save()
  g.translate(x, y - 25 * scale)
  g.rotate(c.rotation || 0)
  g.scale(scale * dir, scale * (1 - crouch))
  g.translate(0, 25)
  for (const sign of [-1, 1]) {
    g.save(); g.scale(sign, 1)
    for (let i = 0; i < 3; i++) {
      const cycle = sign * Math.sin(c.walk * 0.23 + i * 2)
      const foot = 35 - i * 10 + (walking ? cycle * 4 : 0)
      const low = air ? 7 + i * 2 : walking ? 1 + Math.max(0, cycle * 8) : 1
      const knee = 31 - i * 7
      const height = -18 - i * 0.5 - bob * 0.5 - (air ? 8 : 0)
      poly(g, [8, -24, knee, height - 4, foot + 2, -low - 5, foot, -low, knee - 3, height + 2, 9, -12], color, BLACK, 2.8)
      line(g, [knee - 2, height - 2, knee + 1, height + 2], light, 1.7)
    }
    g.restore()
  }
  g.translate(0, -bob)
  for (const sign of [-1, 1]) {
    g.save(); g.scale(sign, 1)
    const raised = (opt.raise && sign === 1) || hurt || happy
    const lift = (raised ? 19 : 0) + Math.sin(phase * 1.18 + sign) * 2
    const handX = raised ? 40 : 42.5
    line(g, [20, -26, 34, -18 - lift * 0.54, handX, -32 - lift], BLACK, 13)
    line(g, [20, -26, 34, -18 - lift * 0.54, handX, -32 - lift], color, 7.5)
    line(g, [21, -28, 29, -23 - lift * 0.54], WHITE, 10)
    line(g, [20, -22, 26, -18 - lift * 0.54], BLACK, 2)
    g.translate(handX, -34 - lift)
    g.rotate((raised ? -0.07 : 0.29) + Math.sin(phase + sign) * 0.08)
    claw(g, team, sign === 1, raised ? 1.1 : 0.32 + Math.sin(phase * 1.3) * 0.3)
    g.restore()
  }
  // An unruly row of shell spikes and a bleached collar.
  draw(g, 'M-30 -27Q-33 -36 -25 -40L-27 -45L-20 -44Q-6 -54 17 -46L25 -48L24 -42Q35 -36 30 -25Q25 -10 0 -12Q-24 -11 -30 -27Z', color, BLACK, 3.1)
  draw(g, 'M-28 -27Q-19 -17 -11 -22Q10 -28 27 -33C27 -17 11 -10 -3 -12Q-24 -12 -28 -27', edge)
  draw(g, 'M-18 -43Q-5 -49 10 -44', null, light, 2)
  draw(g, 'M-29 -27Q-18 -21 0 -23Q21 -23 28 -30L25 -21Q8 -4 -20 -15Z', IVORY, BLACK, 2.3)
  draw(g, 'M-19 -26L-8 -16L-2 -23L6 -16L18 -26', WHITE, BLACK, 1.8)
  draw(g, 'M-5 -22L3 -22L1 -18L14 -13L11 -7L2 -10L-3 -18Z', id === 3 ? RED : SUN, BLACK, 1.8)
  if (hurt) {
    oval(g, 5, -34, 8, 8, BLACK, BLACK, 1)
    oval(g, 5, -30, 5, 3, '#ff798d')
  } else if (happy) {
    draw(g, 'M-13 -35Q2 -29 20 -38Q14 -21 -2 -26Q-11 -28 -13 -35Z', BLACK)
    draw(g, 'M-5 -28Q3 -34 11 -29Q3 -23 -5 -28', '#ff798d')
  } else {
    draw(g, 'M-11 -34Q0 -30 16 -40Q24 -35 19 -31Q8 -24 -8 -28Q-15 -28 -11 -34Z', WHITE, BLACK, 2.35)
    draw(g, 'M-4 -33L-3 -28M3 -34L4 -28M10 -36L12 -30M16 -39L18 -31', null, BLACK, 1.35)
  }
  for (const sign of [-1, 1]) {
    const ex = sign * 14 + 2, ey = -56 + (sign === -1 ? 2 : 0)
    line(g, [sign * 10, -43, ex, ey], BLACK, 8)
    line(g, [sign * 10, -43, ex, ey], color, 3.6)
    if (blink) { line(g, [ex - 8, ey, ex + 8, ey], BLACK, 4); continue }
    oval(g, ex, ey, 10.6, 10.7, WHITE, BLACK, 2.8)
    if (hurt) {
      line(g, [ex - 4, ey - 4, ex + 4, ey + 4], BLACK, 2)
      line(g, [ex + 4, ey - 4, ex - 4, ey + 4], BLACK, 2)
    } else {
      const px = ex + (opt.avatar ? 1 : 3.15), py = ey + 1 - (opt.up || 0)
      dot(g, px, py, 4.6, BLACK)
      dot(g, px + 1.4, py - 1.6, 1.4, WHITE)
      if (!happy) {
        line(g, [ex + 10 * sign, ey - 11, ex - 7 * sign, ey - 4], BLACK, 4.6)
        line(g, [ex + 7 * sign, ey - 13, ex - 2 * sign, ey - 7], BLACK, 2)
      }
    }
  }
  if (id === 0) {
    // Ruby keeps a little hibiscus in her hair.
    for (let j = 0; j < 5; j++) dot(g, -22 + 5.2 * Math.cos(j * 1.257), -63 + 5.2 * Math.sin(j * 1.257), 3.7, '#ff7a91', BLACK, 1.45)
    dot(g, -22, -63, 3.9, SUN, BLACK, 1.4)
  } else if (id === 2 || id === 3) {
    if (id === 2) {
      dot(g, -12, -54, 11, '#7ce9ff20', BLACK, 2.1)
      line(g, [0, -54, 4, -55], BLACK, 2.8)
    } else draw(g, 'M26 -53C36 -51 22 -30 34 -30', null, GOLD, 1.3)
    dot(g, 16, -56, 11.6, '#7ce9ff20', BLACK, 3.8)
    dot(g, 16, -56, 11.6, null, id === 2 ? '#9aabba' : SUN, 1.6)
    line(g, [10, -60, 14, -63], WHITE, 2.6)
  } else if (id === 4 && !hurt) {
    draw(g, 'M-24 -61L0 -58Q4 -60 28 -63L25 -52Q18 -42 7 -52L3 -55L-3 -51Q-11 -43 -21 -51Z', BLACK, BLACK, 2)
    line(g, [9, -56, 18, -57], '#5cd4fa', 2)
    line(g, [-19, -56, -11, -55], '#5cd4fa', 2)
  } else if (id === 5) {
    draw(g, 'M-5 -64Q0 -75 3 -68L12 -75L10 -67L16 -64Z', MINT, BLACK, 2.5)
  }
  g.restore()
}

export function tool(g, index, x, y, size, angle = 0) {
  g.save(); g.translate(x, y); g.rotate(angle); g.scale(size / 48, size / 48)
  switch (index) {
    case 0:
      draw(g, 'M-23 -10L24 0L-18 17L-11 3Z', '#ff98b7', BLACK, 3)
      draw(g, 'M-23 -10L24 0L-10 4Z', '#ffe8ed', BLACK, 2.2)
      draw(g, 'M-10 4L24 0L-4 8L-12 14Z', '#e14d79', BLACK, 2.1)
      line(g, [-12, -6, -4, -4], '#f37e99', 2)
      break
    case 1:
      for (let i = -1; i < 2; i++) {
        g.save(); g.translate(0, i * 13); g.rotate(i * 0.38)
        draw(g, 'M-16 -7L21 0L-16 7L-10 0Z', MINT, BLACK, 2.8)
        line(g, [-10, 0, 13, 0], BLACK, 1.6)
        draw(g, 'M-13 -5L15 0H-7Z', WHITE)
        g.restore()
      }
      break
    case 2:
      draw(g, 'M-9 4L-6 -4C-19 -20 -7 -23 0 -23C13 -23 17 -13 7 -6L8 4Z', RED, BLACK, 3)
      oval(g, -4, -17, 5, 2.8, '#ffd394', null, 0, -0.27)
      box(g, -18, 1, 36, 11, GOLD, BLACK, 3, 3)
      line(g, [-12, 6, 8, 6], SUN, 2)
      box(g, -21, 12, 42, 6, '#8e4375', BLACK, 2)
      break
    case 3:
      draw(g, 'M0 -21V14Q0 24 8 19L10 15', null, BLACK, 5)
      draw(g, 'M0 -21V14Q0 24 8 19L10 15', null, GOLD, 2)
      draw(g, 'M-22 0C-22 -24 21 -27 22 0Q14 -5 9 0Q0 -5 -8 0Q-16 -6 -22 0Z', MINT, BLACK, 3)
      draw(g, 'M-8 0Q-8 -16 1 -18Q9 -12 9 0Q0 -5 -8 0Z', IVORY, BLACK, 1.9)
      break
    case 4:
      line(g, [-9, 15, -13, 20], BLACK, 4); line(g, [9, 15, 13, 20], BLACK, 4)
      oval(g, -13, -12, 9, 5, SUN, BLACK, 2.6, -0.66)
      oval(g, 13, -12, 9, 5, SUN, BLACK, 2.6, 0.66)
      dot(g, 0, 2, 17, RED, BLACK, 3)
      dot(g, 0, 2, 13, IVORY, BLACK, 2)
      line(g, [0, -6, 0, 2, 7, 5], BLACK, 3.2)
      dot(g, 0, 2, 2.5, RED)
      break
    case 5:
      for (let j = -1; j <= 1; j++) line(g, [j * 14, -8, j * 14, 14], BLACK, 5)
      box(g, -22, -3, 44, 13, GOLD, BLACK, 3, 2)
      for (let j = -1; j <= 1; j++) poly(g, [j * 14 - 5, 8, j * 14 + 2, -1, j * 14 + 7, -1, j * 14, 8], BLACK)
      draw(g, 'M-12 -9L0 -23L12 -9Z', SUN, BLACK, 2.5)
      break
  }
  g.restore()
}

export function bill(g, x, y, size, angle = 0) {
  g.save(); g.translate(x, y); g.rotate(angle); g.scale(size / 40, size / 40)
  draw(g, 'M-19 -7Q-8 -13 4 -8L20 -10L18 8Q0 13 -7 8L-20 11Z', '#8cc67e', INK, 2)
  oval(g, 0, 0, 8, 7, '#428e59', INK, 1.2)
  text(g, '$', 0, -0.5, 13, IVORY)
  dot(g, -13, -3, 2.2, '#4d9358')
  dot(g, 12, 4, 2.2, '#4d9358')
  g.restore()
}

export function coffee(g, x, y, t) {
  g.save(); g.translate(x, y + Math.sin(t * 3) * 2)
  oval(g, 0, -15, 27, 24, '#8bffdf48')
  draw(g, 'M-11 -24H11L8 0H-7Z', IVORY, INK, 2.6)
  box(g, -13, -27, 26, 5, INK, INK, 2, 2)
  box(g, -10, -19, 20, 14, '#0f967d', INK, 1.7, 1)
  line(g, [-4, -12, 4, -12], WHITE, 3)
  line(g, [0, -16, 0, -8], WHITE, 3)
  sparkle(g, 13, -28, 7 + Math.sin(t * 4) * 4)
  g.restore()
}

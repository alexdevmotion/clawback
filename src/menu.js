import { ARENAS, CHAPTERS, TEAMS, ITEMS, WIDTH as W, HEIGHT as H, clamp, ease, startMatch, totals } from './model.js'
import { BLACK, INK, WHITE, IVORY, GOLD, SUN, MINT, RED, MUTED, HEAD, ROUND, COND, BODY, line, box, poly, dot, dots, draw, grad, sparkle, text, measure, glyph, fitImage, paragraph, burst, style } from './paint.js'
import { bill, crab, tool } from './actors.js'
import { Scene, paintWater, MOODS } from './world.js'

function panel(g, x, y, w, h, bg = IVORY, r = 9, shadow = 7) {
  box(g, x + 3, y + shadow, w, h, BLACK, BLACK, 4, r)
  box(g, x, y, w, h, bg, BLACK, 4.5, r)
}

export function button(g, ui, id, label, x, y, w, h, opts = {}) {
  const { bg = IVORY, fg = INK, icon, end, size = 33, face = ROUND, skew = true, disabled = false, hint, hold } = opts
  const state = disabled ? '' : ui.hit(id, label, x, y, w, h, hold)
  const hot = state === 'hot', down = state === 'down'
  const color = hot ? (bg === SUN ? '#ffe879' : '#fffad3') : bg
  g.save()
  g.translate(x + w * 0.5, y + h * 0.5 + (down ? 5 : hot ? -3 : 0))
  if (skew) g.transform(1, 0, -0.085, 1, 0, 0)
  if (disabled) g.globalAlpha = 0.55
  if (hot) { g.scale(1.02, 1.02); box(g, -w / 2 - 5, -h / 2 - 5, w + 10, h + 14, WHITE, WHITE, 3, 11) }
  box(g, -w / 2 + 2, -h / 2 + (down ? 2 : 7), w, h, BLACK, BLACK, 4, 8)
  box(g, -w / 2, -h / 2, w, h, color, BLACK, 4.2, 8)
  line(g, [-w / 2 + 7, h / 2 - 5, w / 2 - 7, h / 2 - 5], bg === SUN ? '#ed9b27' : '#16203b23', 4.5)
  line(g, [-w / 2 + 8, -h / 2 + 5, w / 2 - 8, -h / 2 + 5], '#ffffff85', 3.2)
  if (icon) glyph(g, icon, -w / 2 + 37, 0, 20, fg)
  if (end) glyph(g, end, w / 2 - 37, -1, 20, fg)
  if (skew) g.transform(1, 0, 0.085, 1, 0, 0)
  const offset = (icon ? 20 : 0) - (end ? 20 : 0)
  text(g, label.toUpperCase(), offset, (hint ? -10 : -1), size, fg, face, 'center', null, 0, w - 24 - (icon ? 49 : 0) - (end ? 49 : 0))
  if (hint) text(g, hint, offset, h * 0.239, 17.5, fg, COND, 'center', null, 0, w - 20)
  g.restore()
}

export function iconBtn(g, ui, id, label, icon, x, y, r = 27, color = IVORY) {
  const state = ui.hit(id, label, x - r - 2, y - r - 2, r * 2 + 4, r * 2 + 4)
  g.save(); g.translate(x, y + (state === 'down' ? 3 : state === 'hot' ? -2 : 0))
  if (state === 'hot') { g.scale(1.07, 1.07); dot(g, 0, 1, r + 5, WHITE) }
  dot(g, 1, 4, r, BLACK, BLACK, 3)
  dot(g, 0, 0, r, state === 'hot' ? SUN : color, INK, 3.5)
  glyph(g, icon, 0, -0.5, r * 0.74, INK)
  g.restore()
}

function utility(g, ui, x, y) {
  iconBtn(g, ui, 'guide', 'How to play', 'help', x, y)
  iconBtn(g, ui, 'mute', ui.settings.mute ? 'Turn sound on' : 'Mute sound', ui.settings.mute ? 'mute' : 'sound', x + 72, y)
  if (ui.canFullscreen) iconBtn(g, ui, 'full', 'Toggle fullscreen', 'fullscreen', x + 144, y)
}

function logo(g, x, y, width, time) {
  const word = 'CLAWBACK'
  g.save()
  g.translate(x, y + Math.sin(time * 1.84) * 2.4)
  g.rotate(-0.063)
  g.transform(1, 0, -0.074, 1.14, 0, 0)
  const sizes = [...word].map(c => measure(g, c, 157, HEAD))
  const total = sizes.reduce((a, b) => a + b) - 7 * 7
  const scale = width / total
  g.scale(scale, scale)
  const runs = []
  let rx = -total / 2
  for (let i = 0; i < word.length; i++) {
    const mid = rx + sizes[i] * 0.5
    runs.push({ x: mid, y: (mid / total) ** 2 * 122 + (i % 3 - 1) * 3, angle: mid * 0.00027 + (i % 2 - 0.5) * 0.049, str: word[i] })
    rx += sizes[i] - 7
  }
  const layer = (dx, dy, stroke, weight, fill) => {
    for (const q of runs) {
      g.save(); g.translate(q.x + dx, q.y + dy); g.rotate(q.angle)
      text(g, q.str, 0, 0, 157, fill, HEAD, 'center', stroke, weight)
      g.restore()
    }
  }
  layer(4, 17, BLACK, 25, BLACK)
  layer(0, 0, BLACK, 23, BLACK)
  layer(4, 12, '#a93038', 13, '#a93038')
  layer(2, 8, RED, 11, RED)
  layer(0, 0, BLACK, 10, BLACK)
  for (const q of runs) {
    g.save(); g.translate(q.x, q.y); g.rotate(q.angle)
    text(g, q.str, 0, -3, 157, IVORY, HEAD, 'center', BLACK, 8)
    text(g, q.str, 0, 1, 157, grad(g, 0, -37, 0, 58, '#fff5a9', '#ffe347', '#ffbc26'), HEAD)
    g.restore()
  }
  for (const [px, py, size] of [[-278, -23, 16], [68, -58, 12], [260, 8, 9]]) sparkle(g, px, py, size * (0.82 + Math.sin(time * 2 + px) * 0.3))
  g.restore()
}

function paper(g, x, y, size, angle) {
  g.save(); g.translate(x, y); g.rotate(angle); g.scale(size / 35, size / 35)
  draw(g, 'M-12 -17Q-5 -14 14 -16L11 19Q3 16 -14 19Z', IVORY, INK, 1.8)
  draw(g, 'M-7 -10L8 -10M-8 -5L8 -5M-8 0L6 0M-8 5L4 5', null, '#bcbba6', 1.3)
  g.restore()
}

function cover(g, ui) {
  const t = ui.settings.reduced ? 0 : ui.time
  const w = 1457 + Math.sin(t * 0.46) * 9
  fitImage(g, ui.assets.title, W - w, (H - w * 9 / 16) / 2, w, w * 9 / 16)
  if (!ui.settings.reduced) {
    for (let i = 0; i < 7; i++) {
      const age = (t * (46 + i % 3 * 11) + 71 + i * 307) % 1060
      const x = 756 - age * 0.31 + Math.sin(t * 1.86 + i * 5.3) * 29
      const y = age - 126
      g.save(); g.globalAlpha = clamp((x - 470) / 185, 0, 0.97)
      if (i % 2) bill(g, x, y, 35, age * 0.011)
      else paper(g, x, y, 28, age * 0.016)
      g.restore()
    }
    sparkle(g, W - w * 0.052, (H - w * 9 / 16) / 2 + w * 0.069, 13 + Math.max(0, Math.sin(t * 3)) ** 9 * 30)
    sparkle(g, W - w * 0.477, (H - w * 9 / 16) / 2 + w * 0.225, 7 + Math.max(0, Math.cos(t * 3)) ** 12 * 17)
  }
}

export function titleScreen(g, ui) {
  cover(g, ui)
  const t = ui.settings.reduced ? 0 : ui.time
  logo(g, 378, 174, 652, t)
  g.save()
  g.translate(367, 298); g.rotate(-0.056)
  poly(g, [-232, -22, 234, -22, 221, -1, 237, 22, -235, 22, -221, 0], INK, INK, 2)
  text(g, 'A HOSTILE TAKEOVER AT HIGH TIDE', 0, -2, 27, IVORY, COND)
  g.restore()
  g.save()
  const main = ui.settings.chapter > 0 && !ui.settings.finished ? 'Continue story' : 'Story mode'
  button(g, ui, 'story', main, 139, 382, 407, 73, { bg: SUN, end: 'arrow', size: 37 })
  button(g, ui, 'solo', 'Quick match', 139, 478, 407, 67, { size: 32, end: 'arrow' })
  button(g, ui, 'local', 'Pass & play', 139, 567, 407, 67, { size: 32, end: 'arrow' })
  g.restore()
  utility(g, ui, ui.canFullscreen ? 271 : 307, 701)
}

function heading(g, ui, str, note) {
  box(g, 0, 0, W, H, grad(g, 0, 0, 0, H, '#07b9c9', '#4dd8cc', '#9de3bc'))
  for (let i = 0; i < 26; i++) {
    const a = i * Math.PI / 13
    poly(g, [720, 467, 720 + Math.cos(a) * 980, 467 + Math.sin(a) * 980, 720 + Math.cos(a + 0.109) * 980, 467 + Math.sin(a + 0.109) * 980], '#fff47f19')
  }
  dots(g, 0, 0, W, 117, 8, 2.8, '#1b627b6b', -1)
  dots(g, 0, 704, W, 117, 8, 2.8, '#12899169', 1)
  text(g, str, 720, 71, 68, BLACK, HEAD, 'center', BLACK, 11)
  text(g, str, 720, 65, 68, SUN, HEAD, 'center', BLACK, 8)
  if (note) text(g, note, 720, 124, 24, INK, BODY)
}

function arenaCard(g, ui, i, x, y, w, h) {
  const state = ui.hit('arena-' + i, ARENAS[i].name, x, y, w, h)
  const hot = state === 'hot', picked = i === ui.arena
  g.save(); g.translate(x, y - (hot ? 6 : 0) + (state === 'down' ? 4 : 0))
  if (hot) box(g, -7, -7, w + 14, h + 18, WHITE, WHITE, 3, 12)
  panel(g, 0, 0, w, h, picked ? SUN : IVORY, 8)
  g.save()
  g.beginPath(); g.rect(8, 8, w - 16, 209); g.clip()
  if (!ui.thumbs[i]) {
    const thumb = ui.makeCanvas(720, 405), tg = style(thumb.getContext('2d'))
    tg.scale(0.5, 0.5)
    const s = startMatch({ arena: i })
    new Scene(ui.makeCanvas, s).draw(tg, s, 0)
    paintWater(tg, i, s.water, 0)
    ui.thumbs[i] = thumb
  }
  g.drawImage(ui.thumbs[i], 8, 1, w - 16, 237)
  g.restore()
  box(g, 7, 7, w - 14, 211, null, INK, 3)
  if (picked) { dot(g, w - 37, 37, 21, SUN, INK, 3); glyph(g, 'check', w - 37, 37, 17) }
  text(g, ARENAS[i].name.toUpperCase(), w / 2, 250, 32, INK, ROUND)
  text(g, ARENAS[i].mood, w / 2, 286, 19.5, INK, BODY)
  g.restore()
}

function toggle(g, ui, id, label, value, x, y, w) {
  const state = ui.hit(id, label, x, y, w, 53)
  const checked = value === true
  const hot = state === 'hot'
  box(g, x, y + 3, w, 53, BLACK, BLACK, 3, 6)
  box(g, x, y, w, 53, hot ? SUN : IVORY, INK, 3, 6)
  text(g, label.toUpperCase(), x + 17, y + 25, 22, INK, COND, 'left', null, 0, w - 115)
  if (typeof value === 'string') {
    text(g, value, x + w - 28, y + 25, 21, '#00656c', COND, 'right', null, 0, 77)
    glyph(g, 'right', x + w - 14, y + 26, 10)
  } else {
    box(g, x + w - 73, y + 11, 58, 31, checked ? MINT : MUTED, INK, 2.5, 17)
    dot(g, x + w - (checked ? 31 : 57), y + 26.5, 12, WHITE, INK, 2)
  }
}

export function setupScreen(g, ui) {
  heading(g, ui, ui.local ? 'PASS & PLAY' : 'QUICK MATCH', ui.local ? 'Two players, one screen. Red goes first.' : 'You play Shell & Co. Pick your waterfront office.')
  for (let i = 0; i < 3; i++) arenaCard(g, ui, i, 76 + 438 * i, 171, 412, 318)
  const labels = ['INTERN', 'MANAGER', 'CEO']
  if (ui.local) {
    toggle(g, ui, 'clock', 'Turn clock', ui.timed, 273, 536, 276)
    toggle(g, ui, 'arc', 'Full trajectory', ui.settings.assist, 581, 536, 276)
    toggle(g, ui, 'shuffle', 'Shuffle terrain', ui.shuffle, 889, 536, 276)
  } else {
    toggle(g, ui, 'difficulty', 'CPU', labels[ui.difficulty], 112, 536, 281)
    toggle(g, ui, 'clock', 'Turn clock', ui.timed, 424, 536, 281)
    toggle(g, ui, 'arc', 'Full trajectory', ui.settings.assist, 736, 536, 281)
    toggle(g, ui, 'shuffle', 'Shuffle terrain', ui.shuffle, 1048, 536, 281)
  }
  button(g, ui, 'start', 'Start match', 525, 649, 390, 76, { end: 'play', bg: SUN, size: 35 })
  iconBtn(g, ui, 'back', 'Back', 'back', 68, 61, 29)
  iconBtn(g, ui, 'guide', 'How to play', 'help', 1371, 61, 29)
}

export function storyScreen(g, ui) {
  const i = ui.chapter, end = i === 3
  const part = CHAPTERS[i]
  const p = MOODS[part.art]
  box(g, 0, 0, W, H, grad(g, 0, 0, 0, H, p.sky[0], p.sky[1]))
  dots(g, 0, 0, W, 210, 8, 3, '#12173843', -1)
  dots(g, 0, 560, W, 254, 8, 3, '#12173838', 1)
  panel(g, 61, 108, 1316, 595, IVORY, 5, 9)
  g.save()
  poly(g, [74, 121, 720, 121, 646, 689, 74, 689], INK, INK, 4)
  g.clip()
  const z = ui.settings.reduced ? 1 : 1 + ease(ui.age / 8) * 0.055
  fitImage(g, ui.assets['chapter' + (i + 1)], 397 - 323 * z, 405 - 285 * z, 646 * z, 570 * z)
  g.restore()
  poly(g, [74, 121, 720, 121, 646, 689, 74, 689], null, BLACK, 4)
  g.save(); g.translate(96, end ? 618 : 142); g.rotate(-0.04)
  box(g, 4, 5, 285, 44, BLACK)
  box(g, 0, 0, 285, 44, SUN, BLACK, 3)
  text(g, end ? 'EPILOGUE  /  THE REPORT' : 'CHAPTER 0' + (i + 1) + '    /    ' + part.kicker, 143, 21, 22, INK, COND, 'center', null, 0, 259)
  g.restore()
  const x = 759
  text(g, end ? 'SHELL & CO.   •   ONE YEAR LATER' : ARENAS[i].city, x, 161, 21, '#875028', COND, 'left')
  text(g, part.title.toUpperCase(), x - 1, 223, 57, INK, HEAD, 'left', null, 0, 572)
  box(g, x, 272, 559, 122, WHITE, INK, 3.3, 16)
  poly(g, [x + 1, 300, x - 30, 287, x + 1, 331], WHITE, INK, 3.3)
  box(g, x - 2, 301, 6, 28, WHITE)
  text(g, part.speaker, x + 22, 294, 18.5, part.blue ? '#25589f' : '#bd452e', COND, 'left')
  paragraph(g, part.line, x + 22, 330, 517, 23, 26.5, INK, BODY)
  paragraph(g, part.body, x, 431, 562, 22.8, 27.5, INK)
  paragraph(g, part.tip, x, 551, 557, 19.5, 23.5, '#12645b', BODY)
  button(g, ui, end ? 'home' : 'mission', end ? 'Back to menu' : 'Start chapter', x + 4, 609, 335, 65, { bg: SUN, end: 'arrow', size: 30 })
  if (!end) button(g, ui, 'guide', 'How to play', 1124, 611, 190, 61, { size: 23, face: COND, bg: WHITE })
  if (!end) iconBtn(g, ui, 'back', 'Back', 'back', 73, 55, 27)
  for (let j = 0; j < 3; j++) {
    const xx = (ui.settings.finished ? 588 : 632) + j * 88, yy = 754
    const unlocked = j <= ui.settings.chapter
    const hot = unlocked && ui.hit('chapter-' + j, 'Chapter ' + (j + 1), xx - 31, yy - 30, 62, 60) === 'hot'
    dot(g, xx + 2, yy + 4, 25, INK, INK, 3)
    dot(g, xx, yy, 25, hot || j === i ? SUN : unlocked ? IVORY : '#657590', INK, 3)
    if (unlocked) text(g, String(j + 1), xx, yy - 1, 28, INK, ROUND)
    else glyph(g, 'lock', xx, yy - 1, 14, IVORY)
  }
  if (ui.settings.finished) {
    const hot = ui.hit('chapter-3', 'Epilogue', 820, 724, 64, 60)
    dot(g, 852, 754, 25, hot === 'hot' || end ? SUN : IVORY, INK, 3)
    glyph(g, 'trophy', 852, 754, 17)
  }
}

function guide(g, ui) {
  panel(g, 117, 66, 1206, 677, IVORY, 12, 8)
  text(g, 'FIELD GUIDE', 165, 128, 58, INK, HEAD, 'left')
  text(g, 'Empty the rival payroll. A crab in the water is out, whatever its health.', 165, 188, 23.6, INK, BODY, 'left')
  const rows = [
    ['MOVE', 'A / D', 'Scuttle. Your travel meter refills each turn.'],
    ['JUMP', 'W / Q', 'Jump or backflip. Tap jump again to glide.'],
    ['AIM', '↑  ↓  /  F', 'Change angle or face the other way.'],
    ['POWER', '←  →', 'Or drag on the board. Farther means harder.'],
    ['TOSS', 'SPACE', 'Tap to send. Hold to charge, release to throw.'],
    ['SWAP', '1–6 / E', 'Choose or cycle tools. Supplies are shared.'],
  ]
  for (let j = 0; j < rows.length; j++) {
    const [label, key, desc] = rows[j], y = 247 + j * 59
    text(g, label, 166, y, 22.5, INK, COND, 'left')
    box(g, 238, y - 16, 82, 34, INK, INK, 2, 5)
    text(g, key, 279, y, 20.5, IVORY)
    text(g, desc, 332, y, 18.4, INK, BODY, 'left', null, 0, 382)
    const tx = 765
    tool(g, j, tx, y, 39, j === 0 ? -0.33 : 0)
    text(g, ITEMS[j].name.toUpperCase(), tx + 33, y - 12, 21, INK, COND, 'left')
    text(g, ITEMS[j].desc, tx + 33, y + 11, 18.4, INK, BODY, 'left', null, 0, 484)
  }
  line(g, [733, 229, 733, 566], '#19324835', 2)
  text(g, 'Move after tossing to retreat. The sea rises every six turns. Collect fresh coffee to recover 24 HP.', 165, 615, 21.3, '#055f5a', BODY, 'left')
  text(g, 'P / ESC   PAUSE      •      H   GUIDE      •      M   SOUND', 166, 683, 22, INK, COND, 'left')
  button(g, ui, 'close', 'Got it', 1036, 651, 233, 59, { size: 27, bg: SUN, end: 'check' })
  iconBtn(g, ui, 'back', 'Close guide', 'close', 1256, 126, 26)
}

function pause(g, ui) {
  panel(g, 392, 100, 656, 604, IVORY, 13, 9)
  text(g, 'ON BREAK', 720, 176, 61, INK, HEAD)
  text(g, 'Your meeting has been put on hold.', 720, 231, 21.5, INK, BODY)
  button(g, ui, 'resume', 'Resume', 462, 274, 516, 68, { bg: SUN, end: 'play', size: 31 })
  toggle(g, ui, 'arc', 'Full arc', ui.guideArc, 460, 372, 244)
  toggle(g, ui, 'motion', 'Low motion', ui.settings.reduced, 737, 372, 243)
  button(g, ui, 'guide', 'Field guide', 460, 450, 244, 56, { size: 22.5, icon: 'help', skew: false })
  button(g, ui, 'mute', ui.settings.mute ? 'Sound off' : 'Sound on', 737, 450, 243, 56, { size: 22.5, icon: ui.settings.mute ? 'mute' : 'sound', skew: false })
  button(g, ui, 'restart', 'Restart', 460, 531, 244, 56, { size: 22.5, icon: 'retry', skew: false })
  button(g, ui, 'quit', 'Main menu', 737, 531, 243, 56, { size: 22.5, icon: 'menu', skew: false })
  text(g, 'ESC TO RESUME', 720, 648, 22, '#496074', COND)
}

function confirm(g, ui) {
  const quit = ui.modal === 'quit'
  panel(g, 410, 223, 620, 344, IVORY, 11, 9)
  text(g, quit ? 'LEAVE MATCH?' : 'START OVER?', 720, 298, 49, INK, HEAD)
  text(g, 'The current match will be lost.', 720, 360, 24, INK, BODY)
  button(g, ui, 'cancel', 'Keep playing', 466, 430, 250, 65, { size: 25.5, bg: SUN })
  button(g, ui, 'confirm', quit ? 'Leave' : 'Restart', 745, 430, 226, 65, { size: 25.5 })
}

export function modal(g, ui) {
  box(g, 0, 0, W, H, '#090e29b7')
  g.save()
  const t = ui.settings.reduced ? 1 : ease(ui.modalAge / 0.135)
  g.translate(0, (1 - t) * 22)
  if (ui.modal === 'guide') guide(g, ui)
  else if (ui.modal === 'pause') pause(g, ui)
  else confirm(g, ui)
  g.restore()
}

const reveals = [
  ['PAPER TRAIL!', 'A receipt for one seawall. Delivery address, Tax Haven.'],
  ['ACCESS GRANTED!', 'You found Sterling’s keycard. Going up to the boardroom!'],
  ['MOTION CARRIED!', 'The crew has the majority. You’ve turned the tide.'],
]

function storyToken(g, i, t) {
  g.save()
  g.translate(720, 344 + Math.sin(t * 3) * 3)
  g.rotate(-0.175 + Math.sin(t * 2.8) * 0.045)
  burst(g, 0, 0, 122, 76, 17, '#ffdb547a', null, 0, 0.66)
  if (i === 0) {
    draw(g, 'M-48 -57H48V53L38 47L28 55L18 47L8 55L-2 47L-13 55L-23 47L-35 55L-48 48Z', WHITE, INK, 3.1)
    text(g, 'INVOICE', 0, -37, 22, INK, COND)
    line(g, [-39, -22, 38, -22], INK, 2)
    for (let j = 0; j < 3; j++) {
      line(g, [-36, j * 9 - 13, 1 + j * 3, j * 9 - 13], MUTED, 2)
      line(g, [22, j * 9 - 13, 36, j * 9 - 13], MUTED, 2)
    }
    g.save(); g.translate(18, 19); g.rotate(0.35)
    box(g, -43, -15, 86, 31, RED, INK, 2.5, 3)
    text(g, 'SOLD', 0, -1, 25, WHITE, HEAD)
    g.restore()
  } else if (i === 1) {
    box(g, -77, -43, 154, 90, INK, INK, 3.5, 11)
    box(g, -77, -46, 154, 90, grad(g, -57, -38, 40, 31, '#fff691', SUN, GOLD), INK, 3.5, 11)
    box(g, -68, -36, 136, 71, null, '#d27d24', 1.8, 5)
    box(g, -58, -22, 40, 29, '#ffed9f', INK, 2.6, 5)
    line(g, [-46, -21, -46, 5], INK, 1.6)
    line(g, [-30, -21, -30, 5], INK, 1.6)
    line(g, [-57, -8, -18, -8], INK, 1.6)
    text(g, 'VIP', 27, -6, 36, INK, HEAD)
    text(g, 'BLUE CHIP TOWERS', 0, 21, 14, INK, COND)
  } else {
    draw(g, 'M-43 -17L-8 26L56 -42', null, INK, 33)
    draw(g, 'M-43 -17L-8 26L56 -42', null, MINT, 25)
    draw(g, 'M-42 -23L-8 20L54 -46', null, '#d5ffd9', 5)
  }
  sparkle(g, -69, -47, 13 + Math.cos(t * 3.1) * 5, WHITE)
  sparkle(g, 67, 45, 16 + Math.sin(t * 4) * 6, WHITE)
  g.restore()
}

export function report(g, ui) {
  const s = ui.match, win = s.winner === 0, drawGame = s.winner < 0
  const next = win && s.campaign
  const side = Math.max(s.winner, 0)
  const t = ui.settings.reduced ? 0 : ui.time
  box(g, 0, 0, W, H, '#101632bd')
  g.save(); g.translate(0, (1 - ease(ui.age / 0.24)) * (ui.settings.reduced ? 0 : 42))
  panel(g, 206, 84, 1028, 635, IVORY, 12, 12)
  if (next) storyToken(g, s.arena, t)
  else if (s.campaign && s.arena > 0) {
    text(g, 'SHOW THE WHOLE FLIGHT PATH', 720, 305, 19.5, '#415772')
    toggle(g, ui, 'arc', 'Full arc', ui.guideArc, 611, 329, 218)
  }
  const title = next ? reveals[s.arena][0] : drawGame ? 'ALL WASHED UP!' : s.local ? TEAMS[side].name + ' WINS!' : win ? 'TAKEOVER!' : 'DOWNSIZED!'
  text(g, title, 720, 169, 77, INK, HEAD, 'center', null, 0, 770)
  text(g, next ? reveals[s.arena][1] : drawGame ? 'Both companies filed for liquidation.' : win ? 'Blue Chip is officially out of its depth.' : 'Blue Chip has exceeded its quarterly targets.', 720, 233, 23, INK, BODY)
  for (let i = 0; i < 2; i++) {
    const x = i ? 1004 : 436, won = i === s.winner
    box(g, x - 126, 278, 252, 50, TEAMS[i].color, INK, 3.4, 7)
    text(g, TEAMS[i].name, x, 301, 28, WHITE, ROUND, 'center', INK, 4)
    if (won) glyph(g, 'trophy', x + (i ? 156 : -156), 299, 26, INK)
    for (let j = 0; j < 3; j++) {
      const c = s.crabs[i * 3 + j]
      crab(g, { ...c, rotation: 0, face: i ? -1 : 1, floor: true }, x + (j - 1) * 101, 414, 0.77, t, { happy: won, hurt: !won, raise: won })
    }
    const stats = [totals(s, i), s.hits[i] + ' / ' + s.tosses[i], s.dealt[i]]
    stats.forEach((v, j) => text(g, String(v), x, 461 + j * 41, 28, INK, ROUND))
  }
  ;['HP LEFT', 'HITS / TOSSES', 'DAMAGE'].forEach((label, j) => text(g, label, 720, 461 + j * 41, 22, '#415772'))
  const primary = next ? (s.arena === 2 ? 'Epilogue' : 'Next chapter') : 'Rematch'
  button(g, ui, next ? 'next' : 'retry', primary, 332, 599, 382, 68, { bg: SUN, size: 30, end: next ? 'arrow' : 'retry' })
  button(g, ui, s.campaign ? 'home' : 'setup', s.campaign ? 'Main menu' : 'Match setup', 748, 599, 354, 68, { size: 28 })
  if (!s.campaign) iconBtn(g, ui, 'home', 'Main menu', 'menu', 1160, 149, 26)
  g.restore()
}

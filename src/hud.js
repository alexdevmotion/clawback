import { TEAMS, ITEMS, WIDTH as W, HEIGHT as H, clamp, ease, current, isBot, aims, ready, canWalk, totals, remaining, alive } from './model.js'
import { BLACK, WHITE, IVORY, INK, SUN, SKY, GOLD, MINT, RED, MUTED, HEAD, ROUND, BODY, COND, box, poly, line, dot, dots, draw, grad, paint, text, grain, sparkle, style, glyph, measure } from './paint.js'
import { crab, tool } from './actors.js'
import { button, iconBtn } from './menu.js'

function teamCard(g, s, side) {
  const x = side ? 1007 : 433, team = TEAMS[side], active = current(s).side === side
  const p = active ? current(s) : s.crabs.slice(side * 3, 3 * side + 3).find(alive) || s.crabs[side * 3]
  const sign = side ? -1 : 1
  g.save(); g.translate(x, 58)
  const left = -158, right = 158
  const a = active ? SUN : INK
  box(g, left, -31, 316, 70, BLACK, BLACK, 4, 12)
  box(g, left, -35, 316, 69, IVORY, BLACK, 4, 12)
  const tx = side ? -139 : -110
  const title = team.name + (!s.local && side ? '   •   CPU' : '')
  text(g, title, tx, -14, 25.5, INK, COND, 'left', null, 0, 170)
  text(g, String(totals(s, side)), tx + 250, -14, 24.5, INK, ROUND, 'right')
  box(g, tx, 4, 250, 18, '#b8af9e', INK, 2.8, 4)
  for (let j = 0; j < 3; j++) {
    const c = s.crabs[3 * side + j]
    const x0 = tx + j * 82.4 + 2.5
    if (alive(c)) {
      const w = 80 * c.hp / 100
      box(g, x0, 6, w, 14, team.color)
      box(g, x0, 6, w, 4, team.light)
    }
    if (j) line(g, [x0 - 1.8, 5, x0 - 1.8, 21], INK, 3)
  }
  g.translate(-170 * sign, 0)
  dot(g, 0, 2, 45, BLACK, BLACK, 4)
  dot(g, 0, -1, 45, team.color, BLACK, 4)
  dot(g, 0, -1, 40, team.light, a, 3)
  g.save()
  g.beginPath(); g.arc(0, -1, 39, 0, Math.PI * 2); g.clip()
  crab(g, { ...p, face: sign, floor: true, rotation: 0 }, 0, 41, 1.015, s.time, { avatar: true })
  g.restore()
  g.restore()
}

function windDial(g, s) {
  const danger = s.timed && s.turnTime <= 7 && s.phase === 'aim'
  const time = s.timed ? Math.max(0, Math.ceil(s.turnTime)) : '∞'
  g.save(); g.translate(720, 54)
  box(g, -98, -32, 196, 74, BLACK, BLACK, 4.5, 11)
  box(g, -98, -36, 196, 73, INK, BLACK, 4.5, 11)
  box(g, -92, -30, 75, 61, danger ? RED : SUN, null, 0, 7)
  text(g, String(time), -54, 0, 41, INK, ROUND)
  const speed = Math.abs(s.wind)
  glyph(g, 'wind', 7, -13, 14, WHITE)
  text(g, String(speed), 58, -13, 23, WHITE, ROUND)
  g.save(); g.translate(38, 13); g.scale(s.wind < 0 ? -1 : 1, 1)
  for (let i = 0; i < 5; i++) glyph(g, 'right', (i - 2) * 17, 0, 13, i <= Math.floor(speed / 18) ? MINT : '#495670')
  g.restore()
  box(g, -63, 30, 126, 28, BLACK, BLACK, 1, 7)
  text(g, 'TURN  ' + s.turn, 0, 44, 18.5, IVORY)
  g.restore()
}

function walkKeys(g, ui, s) {
  const enabled = canWalk(s) && !isBot(s) && alive(current(s))
  const falling = !current(s).floor && !current(s).gliding && !current(s).launched
  const row = [
    ['west', 'Move left', 'left', 'A'], ['east', 'Move right', 'right', 'D'],
    ['jump', 'Jump or glide', 'jump', 'W'], ['flipJump', 'Backflip', 'retry', 'Q'],
  ]
  for (let j = 0; j < row.length; j++) {
    const [id, label, icon, key] = row[j]
    const x = 26 + j * 63
    const state = enabled && ui.hit(id, label, x, 708, 60, 67, id)
    const active = ui.down.has('Key' + key) || state === 'down'
    const bg = enabled ? active || (falling && id === 'jump') ? SUN : state === 'hot' ? WHITE : '#d7e5df' : '#606b80'
    box(g, x, 717 + (active ? 3 : 0), 55, 53, BLACK, BLACK, 2.5, 7)
    box(g, x, 713 + (active ? 4 : 0), 55, 52, bg, BLACK, 2.7, 7)
    if (id === 'jump' && falling) tool(g, 3, x + 28, 738 + (active ? 4 : 0), 37)
    else glyph(g, icon, x + 28, 738 + (active ? 4 : 0), 18, INK)
    text(g, key, x + 8.5, 722 + (active ? 4 : 0), 12, INK)
  }
  const progress = s.phase === 'flight' ? s.retreat / 1.65 : clamp(1 - s.used / 225, 0, 1)
  text(g, s.phase === 'flight' ? 'RETREAT' : 'MOVE', 25, 787, 17, WHITE, COND, 'left')
  const x = s.phase === 'flight' ? 87 : 72
  box(g, x, 782, 269 - x, 11, '#45536b', BLACK, 2.5, 3)
  if (progress > 0) box(g, x + 1, 783, (267 - x) * progress, 9, progress > 0.28 ? MINT : RED, null, 0, 2)
}

function inventory(g, ui, s) {
  let hover = -1
  for (let i = 0; i < 6; i++) {
    const picked = i === s.item, amount = remaining(s, i)
    const x = 303 + i * 75, y = 714 - (picked ? 5 : 0)
    const enabled = amount && aims(s) && !s.charging
    const state = enabled && ui.hit('item-' + i, ITEMS[i].name, x - 1, y - 3, 71, 74)
    if (state === 'hot') hover = i
    g.save()
    if (!amount) g.globalAlpha = 0.45
    box(g, x, y + 4, 66, 65, BLACK, BLACK, 3, 7)
    box(g, x, y, 66, 65, picked ? SUN : state === 'hot' ? IVORY : '#d2dedc', picked ? IVORY : BLACK, 2.7, 7)
    const a = i === 0 ? -0.37 : i === 2 ? 0.31 : i === 3 ? 0.29 : 0
    tool(g, i, x + 33, y + 31, 43, a)
    text(g, String(i + 1), x + 9, y + 9, 14.5, INK)
    box(g, x + 45, y + 43, 24, 23, BLACK, BLACK, 2, 5)
    text(g, amount === Infinity ? '∞' : String(amount), x + 57, y + 53, amount === Infinity ? 21 : 18, WHITE, ROUND)
    g.restore()
  }
  text(g, ITEMS[s.item].name.toUpperCase(), 525, 793, 18, SUN, COND)
  if (hover >= 0) {
    const item = ITEMS[hover]
    const w = Math.max(203, measure(g, item.desc, 19, BODY) + 35)
    const x = 336 + hover * 75
    box(g, x - w / 2, 622, w, 68, IVORY, BLACK, 3.2, 8)
    text(g, item.name.toUpperCase(), x, 640, 21, INK, COND)
    text(g, item.desc, x, 667, 19, INK, BODY)
  }
}

function aimControls(g, ui, s) {
  const x = 780, enabled = aims(s) && !s.charging
  const state = enabled && ui.hit('face', 'Reverse aim', x, 708, 160, 46)
  box(g, x, 713, 149, 39, state === 'hot' ? SUN : '#2c3c59', BLACK, 2.2, 6)
  g.save(); g.translate(x + 24, 733); g.scale(s.facing, 1)
  glyph(g, 'arrow', 0, 0, 15, state === 'hot' ? INK : IVORY); g.restore()
  text(g, Math.round(s.angle) + '°', x + 79, 731, 24, state === 'hot' ? INK : IVORY, ROUND)
  text(g, 'F', x + 130, 731, 17.5, state === 'hot' ? INK : MUTED)
  text(g, s.item === 5 ? 'RANGE' : 'POWER', 952, 732, 22, IVORY, COND, 'left')
  text(g, Math.round(s.power) + '%', 1123, 732, 26, SUN, ROUND, 'right')
  const bar = enabled && ui.hit('power', 'Adjust power', x, 753, 347, 46, 'power')
  box(g, x, 763, 346, 26, '#485675', bar === 'hot' ? WHITE : BLACK, 2.5, 6)
  const w = 340 * s.power / 100
  box(g, x + 3, 766, w, 20, grad(g, x, 766, x + 317, 766, MINT, SUN, '#ff7154'), null, 0, 3)
  for (let i = 1; i < 20; i++) line(g, [x + 3 + i * 17, 766, x + 3 + i * 17, 785], '#15203999', 1.65)
  const label = s.charging && s.held >= 0.18 ? 'Release!' : s.item === 5 ? 'Build' : s.item === 3 ? 'Fly!' : 'Toss!'
  button(g, ui, 'fire', label, 1160, 714, 245, 72, {
    bg: s.charging ? RED : SUN, size: 33, disabled: !ready(s), hold: 'fire',
    hint: s.item === 5 ? 'TAP TO PLACE' : 'TAP OR HOLD SPACE', skew: false,
  })
}

function status(g, ui, s) {
  const retreat = s.phase === 'flight' && s.retreat > 0 && !isBot(s)
  const tide = s.phase === 'tide', bot = isBot(s)
  const c = current(s), team = TEAMS[c.side]
  const line1 = tide ? 'THE OCEAN™ HAS BEEN PROMOTED' : retreat ? 'RETREAT!' : bot ? c.name + ' IS ON THE CLOCK' : s.phase === 'over' ? 'MEETING ADJOURNED' : 'UNDER REVIEW…'
  const line2 = tide ? 'Fresh coffee restores 24 HP.' : retreat ? 'Scuttle or jump to safety.' : bot ? 'Blue Chip is preparing a response.' : 'Waiting for the dust to settle.'
  if (retreat) walkKeys(g, ui, s)
  else {
    crab(g, { ...c, rotation: 0, floor: true }, 157, 792, 1.06, s.time, { raise: true })
    text(g, team.name, 228, 750, 21, team.light, COND, 'left')
  }
  text(g, line1, 720, 735, 34, SUN, HEAD, 'center', null, 0, 680)
  text(g, line2, 720, 777, 21, IVORY, BODY)
  if (s.phase !== 'over' && s.phase !== 'tide') {
    tool(g, s.item, 1131, 752, 51, -0.22)
    text(g, ITEMS[s.item].name.toUpperCase(), 1184, 750, 25, WHITE, COND, 'left')
  }
}

export function paintHud(g, ui) {
  const s = ui.match
  teamCard(g, s, 0); teamCard(g, s, 1); windDial(g, s)
  iconBtn(g, ui, 'pause', 'Pause', 'pause', 53, 56, 27)
  iconBtn(g, ui, 'guide', 'Field guide', 'help', 122, 56, 27)
  iconBtn(g, ui, 'mute', ui.settings.mute ? 'Turn sound on' : 'Mute sound', ui.settings.mute ? 'mute' : 'sound', ui.canFullscreen ? 1318 : 1387, 56, 27)
  if (ui.canFullscreen) iconBtn(g, ui, 'full', 'Toggle fullscreen', 'fullscreen', 1387, 56, 27)
  if (ui.fx.banner) {
    const q = ui.fx.banner
    const w = measure(g, q.text, 30, ROUND) + 66
    const k = ui.settings.reduced ? 1 : Math.min(ease(q.age / 0.14), ease((q.life - q.age) / 0.2))
    g.save()
    g.translate(720, 165); g.rotate(-0.027); g.scale(k, k)
    box(g, -w / 2 + 3, -25, w, 58, BLACK, BLACK, 3, 6)
    box(g, -w / 2, -28, w, 55, q.color, BLACK, 3.5, 6)
    text(g, q.text, 0, -1, 30, WHITE, ROUND, 'center', INK, 5)
    g.restore()
  } else if (aims(s) && !current(s).floor && !current(s).launched) {
    const hint = current(s).gliding ? 'GOLDEN PARACHUTE   •   STEER WITH A / D' : 'TAP JUMP AGAIN TO GLIDE'
    box(g, 509, 133, 422, 40, SUN, INK, 3, 10)
    text(g, hint, 720, 152, 20.5, INK)
  } else if (aims(s) && s.turn === 1 && !ui.settings.taught) {
    const hint = ui.aimed ? 'TAP TOSS!  OR  PRESS SPACE' : 'DRAG ON THE SKY TO AIM    •    FARTHER FROM YOUR CRAB = MORE POWER'
    const w = measure(g, hint, 20.5, COND) + 36
    box(g, 720 - w / 2, 134, w, 40, IVORY, INK, 3, 10)
    text(g, hint, 720, 153, 20.5, INK)
  } else if (aims(s) && ui.tipTime > 0) {
    const desc = ITEMS[s.item].desc, w = measure(g, desc, 20, BODY) + 44
    box(g, 720 - w / 2, 134, w, 41, IVORY, INK, 3, 9)
    text(g, desc, 720, 153, 20, INK, BODY)
  }
  box(g, -3, 694, W + 6, 121, INK, BLACK, 5)
  box(g, 0, 697, W, 3, '#4d617a')
  if (aims(s)) {
    for (const x of [287, 756, 1143]) line(g, [x, 717, x, 789], '#455573', 2)
    walkKeys(g, ui, s)
    inventory(g, ui, s)
    aimControls(g, ui, s)
  } else status(g, ui, s)
}

import { current, clamp, ease, TEAMS, WIDTH, randomSeed, preview, rad, centerY, loanSpot, isBot, alive, aims } from './model.js'
import { INK, BLACK, WHITE, IVORY, GOLD, SUN, SKY, MINT, RED, ROUND, HEAD, COND, text, line, box, dot, oval, poly, burst, sparkle, measure, glyph } from './paint.js'
import { bill, crab, coffee, tool } from './actors.js'
import { paintWater } from './world.js'

const punchlines = {
  toss: ['PER MY LAST EMAIL!', 'CIRCLE BACK ON THIS!', 'URGENT. NO CONTEXT.', 'JUST A QUICK ONE!', 'KIND REGARDS!', 'I’VE LOOPED YOU IN.'],
  impact: ['OUCH!', 'OOF!', 'YIKES!', 'BONK!', 'GULP!', 'OOF!'],
  splash: ['GONE REMOTE!', 'NOW LIQUID!', 'SPLASH!', 'OFFSHORED!', 'DEEP DIVE!'],
  ko: ['OUT OF OFFICE!', 'DOWNSIZED!', 'LET GO!', 'LOGGED OFF!', 'LAID OFF!'],
  miss: ['REPLY ALL?', 'MARKED AS SPAM', 'UNDELIVERABLE', 'RETURN TO SENDER'],
}
const chapterQuips = [
  [['GIVE US OUR WALL!', 'NO MORE WET SOCKS!', 'MY DESK IS A REEF!'], ['A RISING TIDE LIFTS ALL!', 'SELL THE STAIRS TOO!', 'TRUST THE MARKET!']],
  [['THAT’S OUR SEAWALL!', 'HAND OVER THE KEY!', 'NICE EXPENSE REPORT!'], ['MEMBERS ONLY!', 'NO REFUNDS!', 'THE SAND IS LEASED!']],
  [['ONE CRAB, ONE VOTE!', 'CALL THE VOTE!', 'SAVE THE LIFEBOATS!'], ['I OBJECT!', 'PROFITS ARE BUOYANT!', 'MORE LIQUIDITY!']],
]
const moments = ['POW!', 'BAM!', 'WHAM!', 'KA-CHING!', 'POP!']

export class Effects {
  constructor(seed) {
    this.rng = randomSeed(seed + 1517)
    this.bits = []
    this.labels = []
    this.walkTimes = [0, 0, 0, 0, 0, 0]
    this.shake = 0
    this.flash = 0
    this.freeze = 0
    this.banner = null
    this.caption = null
    this.trailTimer = 0
    this.toss = 0
    this.strike = 0
  }

  pick(list) { return list[(this.rng() * list.length) | 0] }

  label(str, x, y, color, size, life = 1.15, style = 'number', angle = 0) {
    this.labels.push({ str, x, y, color, size, life, style, age: 0, angle })
  }

  particles(x, y, n, style, colors, intensity = 1) {
    for (let j = 0; j < n; j++) {
      const t = this.rng() * Math.PI, v = 50 + this.rng() * 354 * intensity
      this.bits.push({
        x, y, style, age: 0, life: this.rng() * 0.53 + 0.48,
        vx: v * Math.cos(t), vy: -v * Math.sin(t) - intensity * 22, roll: this.rng() * 11 - 5.5,
        size: 3 + this.rng() * 7 * intensity, color: this.pick(colors), gravity: style === 'cash' ? 330 : 635,
      })
    }
  }

  speak(c, str) {
    this.caption = { id: c.id, str, age: 0, life: 0.99 }
  }

  event(s, e, audio, reduced) {
    const { type, x, y, id } = e
    const c = s.crabs[id]
    const play = (name, gain = 1) => audio.sfx(name, gain)
    const impact = (n, duration) => {
      if (reduced) return
      this.shake = Math.max(this.shake, n)
      this.freeze = Math.max(this.freeze, duration)
      this.flash = Math.max(this.flash, duration * 2.3)
    }
    switch (type) {
      case 'turn':
        play(e.turn === 1 ? 'start' : 'turn')
        if (e.turn >= 13 || s.crabs.filter(alive).length <= 3) audio.music('intense')
        this.banner = { color: TEAMS[c.side].color, text: c.name + (isBot(s) ? '  •  CPU TURN' : '  •  YOUR TURN'), age: 0, life: 1.28 }
        this.caption = null
        break
      case 'step':
        this.walkTimes[id] = 0.24
        play('step', 0.44)
        this.particles(x, y - 3, 3, 'dust', [IVORY], 0.16); break
      case 'land':
        play('land', e.hard ? 0.95 : 0.55)
        this.particles(x, y, e.hard ? 13 : 7, 'dust', [IVORY, '#eab868'], e.hard ? 0.34 : 0.21); break
      case 'jump':
        play('jump')
        this.particles(x, y, 10, 'dust', [WHITE, IVORY], 0.28)
        break
      case 'canopy':
        play('canopy')
        this.particles(x, y, 8, 'spark', [SUN, IVORY], 0.28)
        break
      case 'launch':
        this.toss = 0.38
        audio.voice?.(id, 'talk')
        this.banner = null
        play(e.item === 0 || e.item === 1 ? 'launch' : 'lob')
        this.particles(x, y, 7, 'spark', [SUN, IVORY], 0.29)
        if (e.item === 3) this.speak(c, 'OOO UNTIL MONDAY.')
        else if (s.campaign && (s.turn < 3 || this.rng() < 0.53)) this.speak(c, this.pick(chapterQuips[s.arena][c.side]))
        else this.speak(c, this.pick(punchlines.toss))
        break
      case 'depart': this.particles(x, y, 30, 'confetti', [MINT, WHITE, SKY], 0.78); break
      case 'split':
        play('split')
        this.particles(x, y, 15, 'spark', [MINT, WHITE], 0.75); break
      case 'bounce':
        play('tick', 0.52)
        this.particles(x, y, 4, 'spark', [SUN], 0.34); break
      case 'boom':
        play('boom', e.item === 1 ? 0.68 : 1)
        this.particles(x, y, 22, 'debris', [INK, GOLD, '#b37454', IVORY], e.r / 62)
        this.particles(x, y, 16, 'confetti', [RED, WHITE, SUN], e.r / 69)
        this.bits.push({ x, y, style: 'boom', age: 0, size: e.r, life: 0.38, vx: 0, vy: -22, gravity: 0 })
        if (this.strike <= 0) this.label(this.pick(moments), x, y - 47, SUN, 43, 0.64, 'pop', -0.15)
        this.strike = 0.22
        impact(e.r * 0.11, 0.052)
        break
      case 'hit':
        play('hit', 0.95)
        audio.voice?.(id, 'ouch')
        this.label('−' + e.n, x, y - 109, '#ff9975', 37, 1.33, 'number', 0.05)
        if (e.direct) this.particles(x, y, 6, 'cash', ['#aee790'], 0.7)
        break
      case 'ko':
      case 'splash':
        play(type)
        audio.voice?.(id, 'panic')
        this.label(this.pick(punchlines[type]), x, y - 2, WHITE, 32, 1.42, 'pop', 0.11)
        this.particles(x, y, 32, type === 'ko' ? 'cash' : 'water', [WHITE, '#acfafa', '#69e6ec'], 1.03)
        this.particles(x, y, 12, 'spark', [IVORY, SUN], 0.77)
        impact(4, 0.03)
        break
      case 'miss':
        if (e.sea) {
          play('splash', 0.4)
          this.particles(x, y, 11, 'water', [WHITE, '#acfafa'], 0.62)
        }
        if (this.strike <= 0 && !s.flying.length) this.label(this.pick(punchlines.miss), x, y - 25, WHITE, 24, 1.12, 'number', -0.08)
        break
      case 'tide':
        play('tide')
        this.banner = { color: SKY, text: e.round >= 3 ? 'OVERTIME!  •  TIDE RISING' : 'HIGH TIDE!  •  COFFEE BREAK', age: 0, life: 1.82 }
        break
      case 'heal':
        play('heal')
        audio.voice?.(id, 'happy')
        this.label(e.n ? '+' + e.n + ' HP' : 'APPROVED!', x, y - 34, MINT, 36, 1.2)
        this.particles(x, y, 16, 'spark', [MINT, SUN, WHITE], 0.72)
        break
      case 'bridge':
        play('land')
        this.particles(x, y, 19, 'confetti', [SUN, MINT], 0.74)
        this.label('LOAN APPROVED!', x, y - 18, MINT, 29, 1.12); break
      case 'denied':
        play('tick')
        this.label('DENIED!', x, y, RED, 31, 0.89); break
      case 'tick': play('tick', 0.69); break
      case 'timeout':
        this.banner = { color: SUN, text: 'TIME’S UP!', age: 0, life: 0.81 }
        play('tick'); break
      case 'end': {
        const win = s.winner >= 0 && (s.local || s.winner === 0)
        play(win ? 'win' : 'lose')
        audio.music(win ? 'win' : 'lose')
        if (win) {
          for (let i = 0; i < 10; i++) this.particles(72 + i * 144, 105, 13, 'confetti', [RED, SUN, MINT, WHITE, SKY], 0.7)
        }
        this.caption = this.banner = null
        break
      }
    }
  }

  step(dt, s) {
    this.shake = Math.max(0, this.shake - dt * 30)
    this.freeze = Math.max(0, this.freeze - dt)
    this.flash = Math.max(0, this.flash - dt)
    this.toss = Math.max(0, this.toss - dt)
    this.strike = Math.max(0, this.strike - dt)
    this.trailTimer -= dt
    for (let i = 0; i < 6; i++) this.walkTimes[i] = Math.max(0, this.walkTimes[i] - dt)
    if (this.trailTimer <= 0 && s.flying.length) {
      this.trailTimer = 1 / 52
      for (const p of s.flying) {
        this.bits.push({ x: p.x, y: p.y, style: 'trail', life: 0.38, age: 0, vx: 0, vy: 0, gravity: 0, color: p.item === 1 ? MINT : IVORY, size: 5.7 })
      }
    }
    for (const b of this.bits) {
      b.age += dt
      b.x += dt * b.vx
      b.y += dt * b.vy
      b.vy += dt * b.gravity
    }
    this.bits = this.bits.filter(b => b.age < b.life)
    this.labels = this.labels.filter(a => (a.age += dt) < a.life)
    if (this.banner && (this.banner.age += dt) >= this.banner.life) this.banner = null
    if (this.caption && (this.caption.age += dt) >= this.caption.life) this.caption = null
  }

  debris(g) {
    for (const b of this.bits) {
      const t = b.age / b.life, k = Math.max(0, 1 - t), r = b.size * k
      g.save(); g.translate(b.x, b.y)
      g.globalAlpha = Math.min(1, k * 3)
      if (b.roll) g.rotate(b.roll * t)
      switch (b.style) {
        case 'debris': poly(g, [-r, -r, r, -r / 2, r * 0.7, r, -r * 0.8, r], b.color, INK, 1); break
        case 'cash': bill(g, 0, 0, 26 + r); break
        case 'dust': dot(g, 0, 0, r + 1, '#fff5cb96'); break
        case 'spark': sparkle(g, 0, 0, r * 1.5, b.color); break
        case 'water': oval(g, 0, 0, r * 0.54, r, b.color); break
        case 'confetti': box(g, -r * 0.52, -r, r, 2 * r, b.color); break
        case 'trail': dot(g, 0, 0, r, b.color, '#19224047', 1); break
        case 'boom': {
          const v = ease(t * 2.65) * b.size
          g.globalAlpha *= Math.max(0, 1 - t * 1.21)
          burst(g, 0, 0, v * 1.37, v * 1.35, 14, RED, INK, 3.5, 0.59)
          burst(g, 0, 0, v * 1.15, v * 1.12, 12, SUN, IVORY, 2.4, 0.61)
          dot(g, 0, 0, v * 0.65, WHITE)
          break
        }
      }
      g.restore()
    }
  }

  captions(g, s) {
    for (const a of this.labels) {
      const t = a.age / a.life
      const w = measure(g, a.str, a.size, HEAD)
      const x = clamp(a.x, 20 + w * 0.57, WIDTH - 20 - w * 0.57)
      const y = clamp(a.y - ease(t) * (a.style === 'pop' ? 53 : 96), 119, 654)
      const k = ease(t * 7) * (1 + Math.sin(t * Math.PI) * 0.11)
      g.save(); g.translate(x, y); g.rotate(a.angle); g.scale(k, k)
      g.globalAlpha = Math.min(1, (1 - t) * 4.7)
      text(g, a.str, 0, 4, a.size, INK, HEAD, 'center', INK, 8)
      text(g, a.str, 0, 0, a.size, a.color, HEAD, 'center', INK, 6)
      g.restore()
    }
    if (this.caption && alive(s.crabs[this.caption.id])) {
      const c = s.crabs[this.caption.id], w = measure(g, this.caption.str, 20) + 32
      const x = clamp(c.x, 18 + w / 2, WIDTH - 18 - w / 2), y = Math.max(139, c.y - 138)
      g.save()
      g.globalAlpha = Math.min(1, (this.caption.life - this.caption.age) * 7)
      box(g, x - w / 2, y - 17, w, 36, IVORY, INK, 3, 12)
      poly(g, [x - 6, y + 18, x + 7, y + 27, x + 6, y + 17], IVORY, INK, 2)
      line(g, [x - 5, y + 17, x + 6, y + 17], IVORY, 4)
      text(g, this.caption.str, x, y, 20, INK)
      g.restore()
    }
  }
}

function nameTags(g, s) {
  const tags = []
  for (const c of s.crabs) {
    if (!alive(c)) continue
    const team = TEAMS[c.side]
    const active = s.active === c.id && s.phase === 'aim'
    const w = measure(g, c.name, 18) + 55
    const x = clamp(c.x, 9 + w / 2, WIDTH - 9 - w / 2)
    let y = Math.max(133, c.y - (c.gliding ? 158 : active ? Math.max(86, 62 + Math.sin(rad(s.angle)) * 72) : 86))
    for (const tag of tags) if (Math.abs(x - tag.x) < (w + tag.w) / 2 && Math.abs(y - tag.y) < 33) y -= 35
    tags.push({ x, y, w })
    g.save()
    g.translate(x, y)
    if (active) {
      const a = -26 + Math.sin(s.time * 6) * 3
      poly(g, [-12, a - 11, 12, a - 11, 0, a + 1], SUN, INK, 3.7)
    }
    box(g, -w / 2, -13, w, 27, INK, active ? SUN : INK, active ? 3.5 : 2, 6)
    box(g, w / 2 - 39, -11, 37, 23, team.color, null, 0, 4)
    text(g, c.name, -w / 2 + 7, -1, 18, IVORY, COND, 'left')
    text(g, String(c.hp), w / 2 - 20, -1, 18, WHITE, COND, 'center', INK, 2.4)
    g.restore()
  }
}

function targeting(g, s, showAll) {
  if (s.phase !== 'aim' || !alive(current(s))) return
  const c = current(s)
  if (!c.floor) return
  const angle = rad(s.angle), dx = s.facing * Math.cos(angle), dy = -Math.sin(angle)
  const cx = c.x, cy = centerY(c)
  if (s.item === 5) {
    const q = loanSpot(s)
    const tint = q.valid ? MINT : RED
    g.save()
    g.setLineDash([9, 6])
    line(g, [cx, cy, q.x, q.y], INK, 3)
    box(g, q.x - 91, q.y, 182, 20, q.valid ? '#61ffaf97' : '#f33e7399', INK, 3.5, 3)
    g.setLineDash([])
    text(g, q.valid ? 'PLACE HERE' : 'BLOCKED', q.x, q.y - 16, 20, tint, COND, 'center', INK, 4)
    g.restore()
    return
  }
  const life = showAll && !isBot(s) ? 6.1 : 0.93
  const pts = preview(s, life)
  for (const p of pts) {
    if (p.y < 90 || p.x < 4 || p.x >= WIDTH - 4 || (!p.hit && Math.hypot(p.x - cx, p.y - cy) < 70)) continue
    const k = 1 - p.age / life
    const r = 2 + k * 2.7
    if (p.hit && p.hit !== 'split') {
      dot(g, p.x, p.y, 13.5, '#fff7b747', INK, 5)
      dot(g, p.x, p.y, 13.5, null, SUN, 2.3)
      dot(g, p.x, p.y, 4, SUN, INK, 1.7)
    } else {
      dot(g, p.x, p.y, r, p.split ? MINT : WHITE, INK, 1.65)
    }
  }
  const radius = 72
  const x = cx + radius * dx, y = cy + radius * dy
  g.save(); g.translate(x, y); g.rotate(Math.atan2(dy, dx))
  const tint = s.charging ? RED : SUN
  dot(g, 0, 0, 14, '#fff4a522', INK, 6)
  dot(g, 0, 0, 14, null, tint, 3)
  for (let i = 0; i < 4; i++) {
    g.rotate(Math.PI / 2)
    line(g, [9, 0, 20, 0], BLACK, 5)
    line(g, [9, 0, 20, 0], tint, 2.3)
  }
  g.restore()
  if (s.charging) {
    const xx = clamp(c.x, 64, WIDTH - 64)
    box(g, xx - 54, c.y + 13, 108, 13, INK, BLACK, 2, 5)
    box(g, xx - 51, c.y + 16, 102 * s.power / 100, 7, s.power > 87 ? RED : SUN, null, 0, 2)
  }
}

function flight(g, s) {
  for (const p of s.flying) {
    const a = p.item <= 1 ? Math.atan2(p.vy, p.vx) : p.item === 3 ? Math.sin(p.age * 4) * 0.26 : p.age * 8
    if (p.y < 108) {
      const x = clamp(p.x, 25, WIDTH - 25)
      tool(g, p.item, x, 111, 32, a)
      glyph(g, 'up', x, 88, 10, SUN)
    } else tool(g, p.item, p.x, p.y, p.item === 1 && p.split ? 28 : 39, a)
    if (p.item === 4) text(g, Math.max(0, 2.8 - p.age).toFixed(1), p.x, Math.max(128, p.y) - 30, 21, WHITE, COND, 'center', INK, 4)
  }
}

function parachute(g, c, t, elapsed) {
  const open = ease(elapsed / .18)
  const sway = Math.sin(t * 5 + c.id)
  g.save()
  g.translate(c.x, c.y - 30)
  g.rotate(-c.vx * .00072 + sway * .055)
  g.scale(.28 + open * .72, .47 + open * .53)
  for (const x of [-66, -33, 33, 66]) {
    const cords = [x, -57, Math.sign(x) * 29, 0]
    line(g, cords, BLACK, 3.8)
    line(g, cords, IVORY, 1.7)
  }
  g.translate(0, -57)
  g.scale(1, 1 + .045 * sway)
  g.beginPath()
  g.moveTo(-66, 0)
  g.bezierCurveTo(-64, -57, 64, -57, 66, 0)
  for (let x = 66; x > -66; x -= 33) g.quadraticCurveTo(x - 16.5, -12, x - 33, 0)
  g.fillStyle = GOLD; g.fill()
  g.strokeStyle = BLACK; g.lineWidth = 4; g.stroke()
  for (const sign of [-1, 1]) {
    g.save()
    g.scale(sign, 1)
    g.beginPath()
    g.moveTo(0, -42)
    g.quadraticCurveTo(32, -40, 33, 0)
    g.quadraticCurveTo(16.5, -12, 0, 0)
    g.closePath()
    g.fillStyle = SUN; g.fill()
    g.lineWidth = 2; g.stroke()
    g.restore()
  }
  dot(g, 0, -23, 12.5, IVORY, INK, 2.5)
  text(g, '$', 0, -24, 21, INK, ROUND)
  sparkle(g, -31, -30, 7 + 3 * sway)
  g.restore()
}

export function paintBattle(g, game) {
  const { match: s, fx, scene, settings } = game
  const t = settings.reduced ? 1.2 : s.time
  g.save()
  if (fx.shake && !settings.reduced) {
    g.translate(Math.sin(game.time * 113) * fx.shake, Math.cos(game.time * 89) * fx.shake * 0.8)
    g.translate(-13, -7)
    g.scale(1.018, 1.018)
  }
  scene.draw(g, s, t)
  for (const mug of s.coffee) coffee(g, mug.x, mug.y, t)
  for (const c of s.crabs) {
    if (!alive(c)) continue
    const focus = c.id === s.active
    if (c.floor) oval(g, c.x, c.y + 1, 35, 4.2, '#0f1b3c70')
    if (c.gliding) parachute(g, c, t, settings.reduced ? 1 : s.time - c.opened)
    crab(g, c, c.x, c.y, 0.78, t, {
      raise: (focus && (fx.toss > 0 || s.charging)) || s.winner === c.side,
      up: focus ? Math.sin(rad(s.angle)) * 1.91 : 0,
      happy: s.winner === c.side,
      walking: fx.walkTimes[c.id] > 0 || (focus && game.walkDir),
    })
  }
  paintWater(g, s.arena, s.water, t)
  targeting(g, s, game.guideArc)
  nameTags(g, s)
  flight(g, s)
  fx.debris(g)
  fx.captions(g, s)
  if (fx.flash > 0 && !settings.reduced) box(g, 0, 0, WIDTH, 810, 'rgba(255,244,197,' + fx.flash * 1.93 + ')')
  g.restore()
}

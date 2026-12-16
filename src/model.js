// Logical units are independent of pixel density. The fixed tick keeps aim, AI and
// live shots in agreement, even on a slow phone or a high-refresh display.
export const WIDTH = 1440, HEIGHT = 810, SEA = 664, DT = 1 / 120, GRAVITY = 490
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
export const mix = (a, b, t) => a + (b - a) * t
export const rad = a => a * Math.PI / 180
export const deg = a => a * 180 / Math.PI
export const ease = t => 1 - (1 - clamp(t, 0, 1)) ** 3
export function randomSeed(seed) {
  let a = seed | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let x = Math.imul(a ^ a >>> 15, 1 | a)
    x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x
    return ((x ^ x >>> 14) >>> 0) / 4294967296
  }
}

export const TEAMS = [
  { name: 'SHELL & CO.', short: 'SHELL', color: '#ff5b38', light: '#ffad56', edge: '#b52436', names: ['RUBY', 'PINCH', 'CLAUDE'] },
  { name: 'BLUE CHIP', short: 'BLUE', color: '#2890ff', light: '#70efff', edge: '#303cbb', names: ['STERLING', 'CHAD', 'MINT'] },
]

export const ITEMS = [
  { name: 'Pink Slip', desc: 'A single, very final notice.', price: Infinity, radius: 85, cut: 61, damage: 59, kick: 287 },
  { name: 'Stock Split', desc: 'Three smaller problems at the top of the arc.', price: 2, radius: 67, cut: 46, damage: 37, kick: 202 },
  { name: 'Write-off', desc: 'A huge crater and serious pushback.', price: 2, radius: 124, cut: 99, damage: 41, kick: 390 },
  { name: 'Paid Leave', desc: 'Relocate and recover 35 HP. Aim for land.', price: 1, radius: 0, cut: 0, damage: 0, kick: 0 },
  { name: 'Deadline', desc: 'A bouncing clock with a 2.8 second fuse.', price: 3, radius: 109, cut: 76, damage: 71, kick: 315 },
  { name: 'Bridge Loan', desc: 'Build a platform nearby. Keep your turn.', price: 1, radius: 0, cut: 0, damage: 0, kick: 0 },
]

// Silhouettes are assembled from separate lots. They also drive the thumbnails.
export const ARENAS = [
  {
    name: 'Offshore Assets', city: 'THE FINANCIAL DISTRICT', mood: 'High rises. Low expectations.',
    lots: [[0, 256, 411], [256, 421, 483], [463, 637, 542], [803, 977, 542], [1019, 1184, 483], [1184, 1440, 411]],
    spawn: [126, 330, 528], prop: [205, 610], wind: 48, rise: 21, clock: 45,
    signs: ['SEA LEVELS ARE FLAT*', 'GROWTH!', 'LIQUID ASSETS', 'FOR LEASE', 'BOOM!', 'TOO BIG TO SINK'],
  },
  {
    name: 'Tax Haven', city: 'THE EXECUTIVE BEACH', mood: 'Sun, sea and asset seizure.',
    lots: [[0, 428, 507], [472, 644, 432], [796, 968, 432], [1012, 1440, 507]],
    spawn: [112, 338, 537], prop: [229, 613], wind: 73, rise: 25, clock: 45,
    signs: ['EXCLUSIVE ACCESS', 'MEMBERS', 'ONLY', 'SAND SOLD SEPARATELY'],
  },
  {
    name: 'After Hours', city: 'BLUE CHIP TOWERS', mood: 'Overtime. No survivors.',
    lots: [[0, 184, 509], [221, 467, 370], [492, 700, 511], [740, 948, 511], [973, 1219, 370], [1256, 1440, 509]],
    spawn: [93, 326, 562], prop: [260, 672], wind: 87, rise: 28, clock: 42,
    signs: ['BE DISRUPTIVE', 'Q4 FOREVER', 'OPTIMIZE', 'DISRUPT', 'RISE & GRIND', 'SLEEP LATER'],
  },
]

export const CHAPTERS = [
  {
    kicker: 'THE MEMO', title: 'The wall is gone.',
    speaker: 'STERLING  /  CHAIRMAN', blue: true, art: 0,
    line: '“We sold the seawall. Shareholders get a dividend. You get a waterfront office.”',
    body: 'It’s your first day as union rep at Shell & Co. The elevators are full of fish. Get Blue Chip off the roof and find out who bought the wall.',
    tip: 'Take out the three blue suits. Knock them into the sea for an instant exit.',
  },
  {
    kicker: 'THE PAPER TRAIL', title: 'Private beach.',
    speaker: 'RUBY  /  SHOP STEWARD', blue: false, art: 1,
    line: '“They turned our seawall into a swim-up bar. And the towels are on payroll.”',
    body: 'Follow the money to the board retreat. Win back the beach and grab the keycard to Blue Chip Towers before the next shareholder vote.',
    tip: 'Stronger winds here. Try a Stock Split over the far side of the hill.',
  },
  {
    kicker: 'THE FINAL VOTE', title: 'Liquid assets.',
    speaker: 'STERLING  /  CHAIRMAN', blue: true, art: 2,
    line: '“Flooding? We’ve simply reclassified the ocean as a liquid asset.”',
    body: 'The board is one vote away from selling the lifeboats. Break up the midnight meeting and put the company in the claws of the crew.',
    tip: 'The board aims to win. Use Paid Leave to escape a pit and regain 35 HP.',
  },
  {
    kicker: 'THE ANNUAL REPORT', title: 'All claws on deck.',
    speaker: 'RUBY  /  SHOP STEWARD', blue: false, art: 0,
    line: '“First order of business. The sea goes back outside.”',
    body: 'The crew buys back the seawall, votes for a four-day week and turns the boardroom into a public pool. Sterling now teaches water aerobics.',
    tip: 'Shell & Co. is officially a worker-owned co-op. The tide has turned.',
  },
]

export function lotTop(index, lot, x) {
  if (index !== 1) return lot[2]
  const t = (x - lot[0]) / (lot[1] - lot[0])
  return Math.round(lot[2] - 53 * Math.sin(Math.PI * t) + 10 * Math.cos(4 * Math.PI * t) + 3 * Math.cos(8 * Math.PI * t))
}

export class Ground {
  constructor(index, map = ARENAS[index]) {
    this.index = index
    this.mask = new Uint8Array(WIDTH * HEIGHT)
    this.ops = []
    for (const lot of map.lots) {
      for (let x = lot[0]; x < lot[1]; x++) {
        const y0 = lotTop(index, lot, x)
        for (let y = y0; y < HEIGHT; y++) this.mask[y * WIDTH + x] = 1
      }
    }
  }

  solid(x, y) {
    if (x < 0 || x >= WIDTH || y < 0 || y >= HEIGHT) return false
    return this.mask[(y | 0) * WIDTH + (x | 0)] !== 0
  }

  top(x, start = 0, end = HEIGHT) {
    for (let y = Math.max(0, Math.floor(start)); y < end; y++) if (this.solid(x, y)) return y
    return HEIGHT
  }

  bridge(x, y) {
    this.ops.push({ type: 'bridge', x, y })
    for (let j = y; j < y + 20; j++) this.mask.fill(1, j * WIDTH + x - 91, j * WIDTH + x + 91)
  }

  cut(x, y, r) {
    this.ops.push({ type: 'cut', x, y, r })
    for (let j = Math.max(0, Math.ceil(y - r)); j <= Math.min(HEIGHT - 1, y + r); j++) {
      const w = Math.sqrt(Math.max(0, r * r - (j - y) ** 2))
      const l = clamp(Math.ceil(x - w), 0, WIDTH)
      const h = clamp(Math.floor(x + w) + 1, 0, WIDTH)
      if (h > l) this.mask.fill(0, j * WIDTH + l, j * WIDTH + h)
    }
  }
}

export const alive = c => c.hp > 0
export const powerToSpeed = p => 152 + p * 7.8
export const speedToPower = s => (s - 152) / 7.8
export const centerY = c => c.y - 23
export const totals = (s, side) => s.crabs.reduce((n, c) => n + (c.side === side ? c.hp : 0), 0)
export const current = s => s.crabs[s.active]
export const isBot = s => !s.local && current(s).side === 1
export const aims = s => s.phase === 'aim' && !isBot(s)
export const ready = s => aims(s) && alive(current(s)) && current(s).floor
export const remaining = (s, item) => s.stocks[current(s).side][item]
export const choose = (s, arr) => arr[(s.rng() * arr.length) | 0]

export function setTool(s, i) {
  if (i < 0 || i >= ITEMS.length || !remaining(s, i) || s.charging) return false
  s.item = i
  return true
}

// Preserve rotational fairness in hotseat. Both sides receive the same changes
// in elevation and roof width, including where the resort's slopes are sampled.
export function shuffledArena(index, seed) {
  const source = ARENAS[index], rng = randomSeed(seed ^ 0x370c)
  const lots = source.lots.map(lot => [...lot])
  const shift = () => Math.round(rng() * 36) - 18
  for (let i = 0; i < lots.length / 2; i++) {
    const lot = lots[i]
    lot[2] = clamp(lot[2] + Math.round((rng() - 0.53) * 156), 329, 586)
    if (i > 0) {
      const prev = lots[i - 1]
      lot[0] = prev[1] === lot[0] ? prev[1] : Math.max(prev[1] + 16, lot[0] + shift())
    }
    const joined = lot[1] === lots[i + 1][0]
    lot[1] = Math.min(711, lot[1] + shift())
    if (joined) lots[i + 1][0] = lot[1]
    lots[lots.length - 1 - i] = [WIDTH - lot[1], WIDTH - lot[0], lot[2]]
  }
  return { ...source, lots, spawn: source.spawn.map(x => x + Math.round(shift() * 0.68)) }
}

export function startMatch({ arena = 0, difficulty = 1, seed = Date.now(), local = false, timed = true, campaign = false, shuffle = false } = {}) {
  const map = shuffle && !campaign ? shuffledArena(arena, seed) : ARENAS[arena]
  const ground = new Ground(arena, map)
  const s = {
    seed, rng: randomSeed(seed), ground, map, arena, difficulty, local, timed, campaign, shuffle,
    crabs: [], flying: [], events: [], stocks: TEAMS.map(() => ITEMS.map(i => i.price)),
    turn: 0, time: 0, phase: 'intro', phaseTime: 0, turnTime: 0, used: 0, active: 0,
    tosses: [0, 0], hits: [0, 0], kos: [0, 0], dealt: [0, 0], water: SEA, targetWater: SEA,
    item: 0, wind: 0, power: 65, angle: 45, charging: false, facing: 1,
    queue: [1, 1], coffee: [], winner: null, bot: null, ledger: [], retreat: 0,
  }
  for (let side = 0; side < 2; side++) {
    for (let i = 0; i < 3; i++) {
      const x = side ? WIDTH - map.spawn[i] : map.spawn[i]
      s.crabs.push({
        id: s.crabs.length, side, type: i, name: TEAMS[side].names[i], hp: 100,
        x, y: ground.top(x), vx: 0, vy: 0, floor: true, walk: 0, hurt: 0, joy: 0,
        face: side ? -1 : 1, spin: 0, rotation: 0, launched: false, jumpLock: 0,
        settle: 1, still: 0, hitBy: -1,
      })
    }
  }
  nextTurn(s)
  return s
}

function emit(s, type, data = {}) { s.events.push({ type, ...data }) }
function phase(s, p) { s.phase = p; s.phaseTime = 0 }
const latest = s => s.ledger[s.ledger.length - 1]

export function nextTurn(s) {
  if (over(s)) return
  const side = s.turn % 2
  for (let i = 0; i < 3; i++) {
    s.active = side * 3 + s.queue[side]
    s.queue[side] = (s.queue[side] + 1) % 3
    if (alive(current(s))) break
  }
  const c = current(s)
  const foe = s.crabs.filter(q => q.side !== side && alive(q)).sort((a, b) => Math.abs(a.x - c.x) - Math.abs(b.x - c.x))[0]
  s.turn++
  s.wind = Math.round((s.rng() * 2 - 1) * s.map.wind * (s.turn <= 2 && s.campaign && s.arena === 0 ? 0.45 : 1))
  s.angle = 46
  s.facing = Math.sign(foe.x - c.x) || 1
  c.face = s.facing
  // Start close enough to make reading the wind useful from the very first turn.
  const dx = Math.abs(foe.x - c.x)
  s.power = Math.round(clamp(speedToPower(Math.sqrt(GRAVITY * Math.max(dx - 54, 80))), 25, 95))
  s.item = 0
  s.charging = false
  s.turnTime = s.map.clock
  s.used = 0
  s.bot = null
  s.retreat = 0
  s.firedAt = -1
  s.stable = 0
  phase(s, 'aim')
  emit(s, 'turn', { id: c.id, turn: s.turn })
}

function over(s) {
  const a = totals(s, 0), b = totals(s, 1)
  if (a && b) return false
  if (s.phase !== 'over') {
    s.winner = a === b ? -1 : a ? 0 : 1
    phase(s, 'over')
    emit(s, 'end', { winner: s.winner })
  }
  return true
}

export function charge(s) {
  if (!ready(s) || s.charging) return false
  s.charging = true
  s.startPower = s.power
  s.held = 0
  return true
}

export function release(s) {
  if (!s.charging) return false
  s.charging = false
  if (!ready(s)) return false
  return launch(s)
}

export function cancelCharge(s) {
  if (s.charging) s.power = s.startPower
  s.charging = false
}

export function aimAt(s, x, y) {
  if (!aims(s) || s.charging) return
  const c = current(s)
  const dx = x - c.x, dy = centerY(c) - y
  const d = Math.hypot(dx, dy)
  if (d < 8) return
  s.facing = dx >= 0 ? 1 : -1
  c.face = s.facing
  s.angle = clamp(deg(Math.atan2(dy, Math.abs(dx))), -70, 88)
  s.power = clamp((d - 32) / 2.85, 5, 100)
}

export function projectile(c, facing, angle, power, item) {
  const d = rad(angle)
  const ux = Math.cos(d) * facing, uy = -Math.sin(d), v = powerToSpeed(power)
  return {
    x: c.x + ux * 19, y: centerY(c) + uy * 19, vx: v * ux, vy: v * uy,
    item, owner: c.id, age: 0, split: false, facing,
  }
}

// Shared by the aiming dots, bot planner, and the live simulation.
export function fly(s, p, dt = DT) {
  if (p.item === 4 && p.age >= 2.8) return 'hit'
  const ox = p.x, oy = p.y
  p.vx += s.wind * dt
  p.vy += GRAVITY * dt
  p.x += p.vx * dt
  p.y += p.vy * dt
  p.age += dt
  if (p.y > s.water - 1) return 'sea'
  if (p.x < -10 || p.x >= WIDTH + 10 || p.age > 6) return 'miss'
  if (p.item === 4) {
    const top = s.ground.solid(ox, p.y + Math.sign(p.vy) * 7)
    const wall = s.ground.solid(p.x + Math.sign(p.vx) * 7, oy)
    if (top || wall || s.ground.solid(p.x, p.y)) {
      p.x = ox
      p.y = oy
      if (top || !wall) { p.vy *= -0.56; p.vx *= 0.81 }
      if (wall && !top) { p.vx *= -0.63; p.vy *= 0.84 }
      if (Math.abs(p.vy) < 14 && top) p.vy = 0
      if (Math.abs(p.vx) < 7) p.vx = 0
      p.bounced = Math.hypot(p.vx, p.vy) > 61
    }
    return null
  }
  if (s.ground.solid(p.x, p.y) || s.ground.solid(p.x, p.y + 3) || s.ground.solid(p.x + Math.sign(p.vx) * 3, p.y)) return 'hit'
  if (p.item !== 3) {
    for (const c of s.crabs) {
      if (!alive(c) || (c.id === p.owner && p.age < 0.2)) continue
      const x = p.x - c.x
      if (x * x + (p.y - centerY(c)) ** 2 < 23 ** 2) { p.direct = c.id; return 'hit' }
    }
  }
  if (p.item === 1 && !p.split && p.vy >= 0) return 'split'
  return null
}

export function divide(p) {
  return [-1, 0, 1].map(offset => ({
    ...p, split: true, vx: p.vx + offset * 84, vy: p.vy - 30 + Math.abs(offset) * 18,
  }))
}

export function preview(s, limit = 0.93) {
  const q = [projectile(current(s), s.facing, s.angle, s.power, s.item)]
  const dots = []
  while (q.length) {
    const p = q.pop()
    while (p.age < limit) {
      const hit = fly(s, p)
      if (hit || Math.round(p.age / DT) % 7 === 0) {
        dots.push({ x: p.x, y: p.y, age: p.age, hit, split: p.split })
      }
      if (!hit) continue
      if (hit === 'split') q.push(...divide(p))
      break
    }
  }
  return dots
}

export function loanSpot(s) {
  const c = current(s)
  const d = 32 + s.power * 2.85
  const x = clamp(Math.round(c.x + s.facing * Math.cos(rad(s.angle)) * d), 92, WIDTH - 92)
  const y = clamp(Math.round(centerY(c) - Math.sin(rad(s.angle)) * d), 126, Math.floor(s.water - 24))
  const valid = !s.crabs.some(q => alive(q) && Math.abs(q.x - x) <= 107 && q.y >= y + 2 && q.y - 47 < y + 20)
    && [-76, -34, 0, 34, 76].some(dx => !s.ground.solid(x + dx, y))
  return { x, y, valid }
}

export function launch(s) {
  if (s.phase !== 'aim' || !remaining(s, s.item)) return false
  const c = current(s)
  if (!alive(c) || !c.floor) return false
  if (s.item === 5) {
    const { x, y, valid } = loanSpot(s)
    if (!valid) { emit(s, 'denied', { x, y }); return false }
    s.ground.bridge(x, y)
    s.stocks[c.side][5]--
    s.item = 0
    s.charging = false
    emit(s, 'bridge', { x, y })
    return true
  }
  const p = projectile(c, s.facing, s.angle, s.power, s.item)
  s.charging = false
  s.stocks[c.side][s.item]--
  s.tosses[c.side]++
  s.ledger.push({ id: c.id, item: s.item, power: s.power, angle: s.angle, x: c.x, y: c.y, facing: s.facing, hit: false })
  s.flying.push(p)
  s.firedAt = s.time
  s.retreat = s.item === 3 ? 0 : 1.65
  s.used = 0
  phase(s, 'flight')
  emit(s, 'launch', { id: c.id, item: s.item, x: c.x, y: c.y - 23 })
  return true
}

function knockOut(s, c, water) {
  c.gliding = false
  c.hp = 0
  if (c.hitBy !== -1 && s.crabs[c.hitBy].side !== c.side) s.kos[s.crabs[c.hitBy].side]++
  emit(s, water ? 'splash' : 'ko', { x: c.x, y: water ? s.water : c.y - 23, id: c.id })
}

export function impactPower(item, dx, dy, direct = false) {
  const it = ITEMS[item]
  const d = Math.hypot(dx, dy)
  if (d >= it.radius && !direct) return 0
  return direct ? 1 : clamp(1 - Math.max(0, d - 15) / (it.radius - 15), 0, 1)
}

function explode(s, p) {
  const it = ITEMS[p.item]
  s.ground.cut(p.x, p.y, it.cut)
  emit(s, 'boom', { x: p.x, y: p.y, r: it.cut, item: p.item })
  const attacker = s.crabs[p.owner]
  for (const c of s.crabs) {
    if (!alive(c)) continue
    const dx = c.x - p.x, dy = centerY(c) - p.y
    const force = impactPower(p.item, dx, dy, c.id === p.direct)
    if (!force) continue
    const loss = Math.min(c.hp, Math.ceil(force * it.damage))
    c.hp -= loss
    if (attacker.side !== c.side) {
      s.dealt[attacker.side] += loss
      if (!latest(s).hit) {
        latest(s).hit = true
        s.hits[attacker.side]++
      }
    }
    c.hitBy = attacker.id
    c.hurt = 0.7
    const dir = (Math.abs(dx) < 3 ? Math.sign(p.vx) : Math.sign(dx)) || 1
    c.vx = c.vx * 0.25 + it.kick * dir * force * 0.77
    c.vy = Math.min(0, c.vy * 0.25) - (0.25 + force * 0.86) * it.kick
    c.spin = dir * (6 + 8 * force)
    c.floor = false
    c.launched = true
    c.gliding = false
    emit(s, 'hit', { id: c.id, x: c.x, y: c.y - 34, n: loss, direct: c.id === p.direct })
    if (!alive(c)) knockOut(s, c, false)
  }
  for (const c of s.crabs) if (alive(c) && c.floor && !s.ground.solid(c.x, c.y)) c.floor = false
}

// Paid Leave looks for a legal landing spot in a fan around the umbrella.
// A miss consumes the voucher but never places a crab in a wall or the sea.
export function landing(s, x, y, owner) {
  for (let offset = 0; offset <= 70; offset += 7) {
    for (const d of [1, -1]) {
      const nx = Math.round(x + offset * d)
      if (nx < 17 || nx >= WIDTH - 17) continue
      const top = s.ground.top(nx, y - 100, Math.min(s.water - 6, y + 100))
      if (top >= s.water - 6 || s.ground.solid(nx, top - 1) || s.ground.solid(nx, top - 26)) continue
      if (s.ground.solid(nx - 10, top - 21) || s.ground.solid(nx + 10, top - 21)) continue
      if (s.crabs.some(c => c.id !== owner && alive(c) && Math.hypot(c.x - nx, c.y - top) < 49)) continue
      return { x: nx, y: top }
    }
  }
  return null
}

function heal(s, c, n) {
  const gain = Math.min(100 - c.hp, n)
  c.hp += gain
  c.joy = 0.8
  emit(s, 'heal', { id: c.id, x: c.x, y: c.y - 30, n: gain })
}

function moveObjects(s) {
  const out = []
  for (const p of s.flying) {
    const result = fly(s, p)
    if (p.bounced) { emit(s, 'bounce', { x: p.x, y: p.y }); p.bounced = false }
    if (!result) { out.push(p); continue }
    if (result === 'split') {
      out.push(...divide(p))
      emit(s, 'split', { x: p.x, y: p.y })
    } else if (p.item === 3) {
      const spot = result === 'hit' && landing(s, p.x, p.y, p.owner)
      const c = s.crabs[p.owner]
      if (spot && alive(c)) {
        emit(s, 'depart', { x: c.x, y: c.y - 23 })
        Object.assign(c, spot, { vx: 0, vy: 0, floor: true, hitBy: -1, spin: 0, rotation: 0 })
        heal(s, c, 35)
      } else {
        emit(s, 'denied', { x: clamp(p.x, 100, WIDTH - 100), y: Math.min(s.water, p.y) })
      }
    } else if (result === 'hit') explode(s, p)
    else emit(s, 'miss', { x: clamp(p.x, 1, WIDTH - 1), y: Math.min(s.water, p.y), sea: result === 'sea' })
  }
  s.flying = out
}

export const canWalk = s => (s.phase === 'aim' && !s.charging && (s.used < 225 || !current(s).floor)) || (s.phase === 'flight' && s.retreat > 0)

export function jump(s, dir = 0, flip = false) {
  const c = current(s)
  // A second jump opens a wind-drift canopy. It can save a misstep but
  // cannot cancel another team's knockback or extend an expired turn.
  if (!c.floor && !flip && !c.launched && !c.gliding && alive(c) &&
      ((s.phase === 'aim' && !s.charging) || (s.phase === 'flight' && s.retreat > 0))) {
    c.gliding = true
    c.opened = s.time
    c.rotation = c.spin = 0
    c.vy = Math.min(87, c.vy)
    emit(s, 'canopy', { id: c.id, x: c.x, y: c.y - 62 })
    return true
  }
  if (!canWalk(s) || !alive(c) || !c.floor || c.jumpLock > 0) return false
  c.floor = false
  c.vy = flip ? -460 : -383
  c.vx = dir ? dir * (flip ? 147 : 208) : flip ? -c.face * 147 : c.face * 102
  c.spin = flip ? -c.face * 6.7 : 0
  c.jumpLock = 0.28
  c.hitBy = -1
  s.used += flip ? 108 : 87
  emit(s, 'jump', { id: c.id, x: c.x, y: c.y, flip })
  return true
}

// A jump onto a teammate shouldn't leave two crabs occupying the same pixel.
// Follow the local surface in both directions, stopping at walls and gaps.
function settleLanding(s, c) {
  const occupied = (x, y) => s.crabs.some(q => q !== c && alive(q) && q.floor &&
    Math.abs(q.x - x) < 38 && Math.abs(q.y - y) < 36)
  if (!occupied(c.x, c.y)) return
  const dir = c.vx > 0 ? -1 : 1
  const routes = [{ dx: dir, y: c.y }, { dx: -dir, y: c.y }]
  for (let d = 1; d <= 48; d++) {
    for (const route of routes) {
      if (route.blocked) continue
      const x = c.x + route.dx * d
      const y = s.ground.top(x, route.y - 5, route.y + 6)
      if (x < 9 || x > WIDTH - 9 || y >= s.water || s.ground.solid(x, y - 1) ||
          s.ground.solid(x, y - 20) || s.ground.solid(x, y - 39)) {
        route.blocked = true
        continue
      }
      route.y = y
      if (occupied(x, y)) continue
      c.x = x
      c.y = y
      return
    }
  }
}

function moveCrab(s, c, control) {
  c.hurt = Math.max(0, c.hurt - DT)
  c.joy = Math.max(0, c.joy - DT)
  c.jumpLock = Math.max(0, c.jumpLock - DT)
  c.settle += DT
  const dir = canWalk(s) && !c.launched && s.active === c.id ? control : 0
  if (c.floor && !s.ground.solid(c.x, c.y)) c.floor = false
  if (c.floor) {
    if (dir !== 0) {
      const dx = dir * 119 * DT, nx = c.x + dx
      const wall = s.ground.solid(nx, c.y - 7) || s.ground.solid(nx + dir * 7, c.y - 17)
      const occupied = s.crabs.some(q => q !== c && alive(q) && Math.abs(q.x - nx) < 37 && Math.abs(q.y - c.y) < 36 && Math.abs(q.x - nx) < Math.abs(q.x - c.x))
      if (!wall && !occupied && nx > 8 && nx < WIDTH - 8) {
        c.x = nx
        c.hitBy = -1
        const nt = s.ground.top(nx, c.y - 6, c.y + 9)
        if (nt < HEIGHT) c.y = nt
        else { c.floor = false; c.vx = dir * 119 }
        const w = c.walk
        c.walk += Math.abs(dx)
        if ((w / 28 | 0) !== (c.walk / 28 | 0)) emit(s, 'step', { id: c.id, x: c.x, y: c.y })
        s.used += Math.abs(dx)
      }
    }
    return
  }
  if (c.gliding) {
    // Keep upward momentum. Drag catches the crab on the way down.
    c.vx = mix(c.vx, dir * 194 + s.wind * .88, .041)
  } else if (!c.launched && dir) c.vx = mix(c.vx, dir * 194, 0.056)
  if (c.launched) c.vx *= 0.997
  c.vy = Math.min(c.gliding ? 87 : 710, c.vy + 880 * DT)
  c.rotation += c.spin * DT
  let nx = c.x + c.vx * DT
  if (nx < 2 || nx >= WIDTH - 2 || s.ground.solid(nx, c.y - 18) || s.ground.solid(nx, c.y - 4)) {
    c.vx *= c.launched ? -0.37 : 0
    nx = c.x
  }
  c.x = nx
  const ny = c.y + c.vy * DT
  if (c.vy >= 0 && s.ground.solid(c.x, ny)) {
    let y = Math.floor(ny)
    while (y > 0 && s.ground.solid(c.x, y - 1)) y--
    c.y = y
    settleLanding(s, c)
    if (c.vy > 120 || c.gliding) emit(s, 'land', { id: c.id, x: c.x, y: c.y, hard: c.launched })
    c.floor = true
    c.vx = c.vy = c.spin = c.rotation = c.settle = 0
    c.launched = false
    c.gliding = false
  } else if (c.vy < 0 && s.ground.solid(c.x, ny - 36) && !s.ground.solid(c.x, c.y - 36)) {
    c.vy = 63
  } else c.y = ny
}

function pickCoffee(s) {
  for (const mug of s.coffee) {
    if (mug.used) continue
    if (!s.ground.solid(mug.x, mug.y + 1)) {
      mug.y = Math.min(mug.y + DT * 115, s.ground.top(mug.x, mug.y))
    }
    if (mug.y >= s.water) { mug.used = true; continue }
    for (const c of s.crabs) {
      if (!alive(c) || c.hp >= 100 || Math.hypot(c.x - mug.x, c.y - mug.y) > 40) continue
      heal(s, c, 24)
      mug.used = true
      break
    }
  }
  s.coffee = s.coffee.filter(m => !m.used)
}

function addCoffee(s) {
  for (const side of [0, 1]) {
    const c = s.crabs.filter(q => q.side === side && alive(q)).sort((a, b) => a.hp - b.hp)[0]
    if (!c) continue
    for (const d of [1, -1, 0.7, -0.7]) {
      const x = c.x + d * 87
      const y = s.ground.top(x)
      if (x < 10 || x > WIDTH - 10 || y > s.water - 18 || Math.abs(c.y - y) > 120) continue
      s.coffee.push({ x, y, used: false })
      break
    }
  }
}

function finishTurn(s) {
  if (over(s)) return
  if (s.turn % 6 === 0) {
    const round = s.turn / 6
    s.targetWater -= s.map.rise + (round - 1) * 10
    s.coffee = []
    phase(s, 'tide')
    emit(s, 'tide', { round, height: s.water - s.targetWater })
  } else nextTurn(s)
}

export function tick(s, input = {}) {
  s.time += DT
  s.phaseTime += DT
  if (s.phase === 'over') return
  const c = current(s)
  const previous = s.phase
  if (s.phase === 'aim') {
    if (s.timed) {
      const sec = Math.ceil(s.turnTime)
      s.turnTime -= DT
      if (sec <= 6 && Math.ceil(s.turnTime) !== sec) emit(s, 'tick')
      if (s.turnTime <= 0) {
        cancelCharge(s)
        emit(s, 'timeout', { id: c.id })
        phase(s, 'resolve')
      }
    }
    if (s.charging) {
      s.held += DT
      if (s.held > 0.18 && s.item !== 5) {
        const cycle = ((s.held - 0.18) * 0.76) % 2
        s.power = 5 + 95 * (cycle > 1 ? 2 - cycle : cycle)
      }
    } else if (input.pitch || input.power) {
      s.angle = clamp(s.angle + (input.pitch || 0) * DT * 54, -70, 88)
      s.power = clamp(s.power + (input.power || 0) * DT * 45, 5, 100)
    }
  }
  if (s.phase === 'flight') {
    s.retreat = Math.max(0, s.retreat - DT)
    moveObjects(s)
    if (!s.flying.length && (s.retreat <= 0 || !alive(c) || c.launched)) phase(s, 'resolve')
  }
  if (s.phase === 'tide' && s.phaseTime > 0.53) s.water = Math.max(s.targetWater, s.water - 45 * DT)
  for (const crab of s.crabs) {
    if (!alive(crab)) continue
    moveCrab(s, crab, input.walk || 0)
    if (crab.y >= s.water + 2) knockOut(s, crab, true)
  }
  pickCoffee(s)
  if (previous === 'aim' && !alive(c)) {
    cancelCharge(s)
    phase(s, 'resolve')
  }
  if (s.phase === 'resolve') {
    const stable = s.crabs.every(q => !alive(q) || q.floor)
    s.stable = stable ? s.stable + DT : 0
    if (s.stable >= 0.86 || s.phaseTime >= 5) finishTurn(s)
  }
  if (s.phase === 'tide' && s.water <= s.targetWater && s.phaseTime > 1.78) {
    if (over(s)) return
    addCoffee(s)
    nextTurn(s)
  }
}

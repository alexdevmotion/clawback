import {
  alive, centerY, clamp, current, deg, DT, GRAVITY, impactPower, ITEMS, launch,
  landing, mix, remaining, WIDTH, speedToPower, projectile, fly, divide,
} from './model.js'

// Search in "seconds to target" space instead of evenly sampling angles. It
// covers both low and high arcs and keeps the cost bounded even on phones.
function trajectory(s, target, time, offset) {
  const c = current(s)
  const dx = target.x + offset - c.x - s.wind * time * time / 2
  const dy = centerY(c) - target.y + GRAVITY * time * (time + DT) / 2
  const power = speedToPower((Math.hypot(dx, dy) - 19) / time)
  const angle = deg(Math.atan2(dy, Math.abs(dx)))
  if (power < 5 || power > 100 || angle < -70 || angle > 88) return null
  return { facing: Math.sign(dx) || 1, angle, power }
}

function grade(s, p) {
  const actor = current(s), item = ITEMS[p.item]
  let score = 0
  for (const q of s.crabs) {
    if (!alive(q)) continue
    const f = impactPower(p.item, q.x - p.x, centerY(q) - p.y, q.id === p.direct)
    if (f <= 0) continue
    const push = f * (Math.sign(q.x - p.x) || Math.sign(p.vx)) * item.kick * 0.41
    const loss = Math.ceil(f * item.damage)
    const drop = s.ground.top(q.x + push, Math.max(0, q.y - 85)) >= s.water
    const likelyOut = loss >= q.hp || (drop && f > 0.55)
    score += (Math.min(loss, q.hp) + (likelyOut ? 43 : 0)) * (q.side === actor.side ? -1.65 : 1)
  }
  return score
}

function forecast(s, move) {
  const c = current(s)
  const list = [projectile(c, move.facing, move.angle, move.power, move.item)]
  let score = 0
  while (list.length) {
    const p = list.pop()
    let result = null
    while (!result) result = fly(s, p)
    if (result === 'split') { list.push(...divide(p)); continue }
    if (result !== 'hit') continue
    if (p.item === 3) {
      const spot = landing(s, p.x, p.y, c.id)
      if (!spot) continue
      score += Math.min(35, 100 - c.hp) + (c.y - spot.y) / 3 + (c.hp < 34 ? 22 : 0)
    } else score += grade(s, p)
  }
  return score
}

export function plan(s) {
  const c = current(s)
  let best = null
  const options = [0, 1, 2, 4].filter(i => remaining(s, i) > 0)
  const scan = (target, item, offset, t) => {
    const move = trajectory(s, target, t, offset)
    if (!move) return
    move.item = item
    const value = forecast(s, move)
    // Keep a little variety. The board tends to save expensive perks.
    move.score = value + s.rng() * 8 - (item === 0 ? 0 : 7) - t * 1.2
    if (!best || move.score > best.score) best = move
  }
  for (const q of s.crabs) {
    if (!alive(q) || q.side === c.side) continue
    const target = { x: q.x, y: centerY(q) }
    for (let t = 0.37; t <= 3.8; t += 0.19) {
      for (const item of options) {
        if (item === 4 && t > 2.8) continue
        scan(target, item, 0, t)
        if (item === 4) scan(target, item, -Math.sign(q.x - c.x) * 80, t)
        if (item === 2) scan(target, item, Math.sign(q.x - c.x) * 31, t)
      }
    }
  }
  if (remaining(s, 3) && (c.hp <= 42 || c.y > s.water - 45 || !best || best.score < 5)) {
    for (let x = 60; x < WIDTH; x += 116) {
      const top = s.ground.top(x)
      if (top >= s.water) continue
      for (let t = 0.9; t < 3.5; t += 0.45) scan({ x, y: top }, 3, 0, t)
    }
  }
  if (!best) best = { angle: 54, power: 64, item: 0, facing: c.face, score: 0 }
  // Errors are applied *after* planning. No AI side knows the player's future
  // position, changes the live physics, or receives bonus HP.
  if (best.item !== 3) {
    const err = [1.32, 0.72, 0.32][s.difficulty]
    best.angle = clamp(best.angle + err * (s.rng() - 0.5) * 8, -70, 88)
    best.power = clamp(best.power + err * (s.rng() - 0.5) * 13, 5, 100)
  }
  return best
}

function stride(s) {
  const c = current(s)
  const mug = s.coffee.find(m => Math.abs(c.x - m.x) <= 144 && Math.abs(c.y - m.y) < 40 && c.hp < 95)
  const dir = mug ? Math.sign(mug.x - c.x) : s.rng() < 0.5 ? 1 : -1
  const max = mug ? Math.abs(mug.x - c.x) - 12 : 28 + s.rng() * 53
  let distance = 0
  for (let i = 1; i < max + 22; i++) {
    const x = c.x + dir * i
    if (x < 15 || x >= WIDTH - 15 || !s.ground.solid(x, c.y + 22) || s.ground.solid(x, c.y - 14)) break
    if (s.crabs.some(q => q !== c && alive(q) && Math.abs(q.x - x) < 39 && Math.abs(q.y - c.y) < 35)) break
    distance++
  }
  return { dir, duration: Math.max(0, distance - 21) / 119 }
}

// Called immediately before a tick for the CPU side. Movement and aiming are
// visible so a local player can read what is happening and learn from a shot.
export function botInput(s) {
  if (s.phase !== 'aim') return {}
  if (!s.bot) s.bot = { step: stride(s), startPower: s.power, startAngle: s.angle }
  const b = s.bot
  const now = s.phaseTime - 0.56
  if (now < 0) return {}
  if (now < b.step.duration) return { walk: b.step.dir }
  if (!current(s).floor) return {}
  if (!b.move) {
    b.move = plan(s)
    b.start = now
    s.item = b.move.item
    s.facing = b.move.facing
    current(s).face = s.facing
  }
  const t = now - b.start
  s.angle = mix(b.startAngle, b.move.angle, clamp(t / 0.61, 0, 1))
  s.power = mix(b.startPower, b.move.power, clamp(t / 0.83, 0, 1))
  if (t >= 1.19) launch(s)
  return {}
}

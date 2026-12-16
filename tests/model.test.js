import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ARENAS, DT, HEIGHT, ITEMS, SEA, WIDTH, Ground, aimAt, cancelCharge, charge, current,
  launch, loanSpot, preview, release, remaining, setTool, shuffledArena, startMatch, tick,
} from '../src/model.js'

const fresh = () => startMatch({ seed: 144, local: true, campaign: true })
function advance(s, until, max = 8) {
  const end = s.time + max
  while (s.time < end && !until(s)) tick(s)
  assert.ok(until(s), 'state reached within ' + max + ' seconds')
}

test('destructible lots preserve edges, material ordering and empty space', () => {
  const g = new Ground(0)
  assert.equal(g.top(-1), HEIGHT)
  assert.equal(g.top(WIDTH), HEIGHT)
  assert.equal(g.top(720), HEIGHT)
  assert.equal(g.top(132), ARENAS[0].lots[0][2])
  g.bridge(720, 472)
  assert.equal(g.top(720), 472)
  assert.equal(g.solid(720, 491), true)
  assert.equal(g.solid(720, 492), false)
  g.cut(720, 480, 26)
  assert.equal(g.top(720), HEIGHT)
  assert.equal(g.top(750), 472)
  g.cut(3, 464, 108)
  assert.equal(g.solid(WIDTH - 1, 464), true)
  g.cut(WIDTH - 3, 550, 108)
  assert.equal(g.solid(0, 605), true)
  assert.deepEqual(g.ops.map(op => op.type), ['bridge', 'cut', 'cut', 'cut'])
})

test('shuffled boards preserve width, dry starts, symmetry and seed', () => {
  for (const [arena] of ARENAS.entries()) {
    assert.notDeepEqual(shuffledArena(arena, 2713), shuffledArena(arena, 2714))
    for (let seed = 0; seed < 80; seed++) {
      const map = shuffledArena(arena, seed)
      assert.deepEqual(map, shuffledArena(arena, seed))
      for (const [i, lot] of map.lots.entries()) {
        const [left, right, y] = lot
        assert.deepEqual(map.lots.at(-1 - i), [WIDTH - right, WIDTH - left, y])
        assert.ok(y < SEA && left >= 0 && right <= WIDTH && right - left > 110)
        if (i) assert.ok(map.lots[i - 1][1] <= left)
      }
      for (const x of [...map.spawn, ...map.prop]) {
        assert.ok(map.lots.some(([l, r]) => x >= l && x < r))
        assert.ok(map.lots.some(([l, r]) => WIDTH - x >= l && WIDTH - x < r))
      }
    }
  }
})

test('hold changes strength, cancellation restores aim, a tap preserves power', () => {
  const s = fresh(), c = current(s)
  aimAt(s, c.x + 150, c.y - 126)
  const p = s.power
  assert.ok(p > 5 && p < 100)
  assert.equal(charge(s), true)
  assert.equal(charge(s), false)
  advance(s, t => t.held > 1)
  assert.notEqual(s.power, p)
  cancelCharge(s)
  assert.equal(s.power, p)
  assert.equal(release(s), false)
  charge(s)
  tick(s)
  assert.equal(release(s), true)
  assert.equal(s.ledger[0].power, p)
  assert.equal(release(s), false)
  assert.equal(s.flying.length, 1)
})

test('the flight predictor matches live points of impact in wind', () => {
  for (const item of [0, 2, 4]) {
    const s = fresh()
    setTool(s, item)
    const endpoint = preview(s, 6).at(-1)
    assert.equal(endpoint.hit, 'hit')
    assert.ok(launch(s))
    assert.equal(s.turn, 1)
    assert.equal(s.phase, 'flight')
    advance(s, t => t.turn > 1)
    assert.equal(s.active, 4)
    assert.equal(s.ground.ops.length, 1)
    const cut = s.ground.ops[0]
    assert.equal(cut.x, endpoint.x)
    assert.equal(cut.y, endpoint.y)
    assert.equal(cut.r, ITEMS[item].cut)
    assert.equal(s.hits[0], 1)
    assert.equal(s.stocks[0][item], ITEMS[item].price - 1)
    if (item === 4) {
      assert.ok(s.events.some(e => e.type === 'bounce'))
      assert.ok(endpoint.age >= 2.8 && endpoint.age < 2.8 + 2 * DT)
    }
  }
})

test('one Stock Split produces three separate physical impacts but scores one hit', () => {
  const s = fresh()
  setTool(s, 1)
  launch(s)
  advance(s, t => t.flying.length === 3)
  assert.ok(s.flying.every(p => p.split))
  assert.equal(new Set(s.flying.map(p => p.vx)).size, 3)
  advance(s, t => t.turn > 1)
  assert.equal(s.ground.ops.length, 3)
  assert.equal(s.tosses[0], 1)
  assert.equal(s.hits[0], 1)
  assert.equal(s.stocks[0][1], 1)
  assert.equal(s.stocks[1][1], 2)
})

test('Paid Leave heals once, relocates to a supported surface and avoids other crabs', () => {
  const s = fresh(), c = current(s), x = c.x
  c.hp = 42
  setTool(s, 3)
  launch(s)
  advance(s, t => t.turn > 1)
  assert.notEqual(c.x, x)
  assert.equal(c.hp, 77)
  assert.equal(s.stocks[0][3], 0)
  assert.equal(s.stocks[1][3], 1)
  assert.equal(s.ground.solid(c.x, c.y), true)
  assert.equal(s.ground.solid(c.x, c.y - 1), false)
  assert.ok(s.crabs.every(q => q === c || Math.hypot(q.x - c.x, q.y - c.y) >= 49))
  assert.equal(s.ground.ops.length, 0)
})

test('Bridge Loan rejects overlap, preserves the voucher on denial, keeps the turn', () => {
  const s = fresh()
  setTool(s, 5)
  aimAt(s, current(s).x + 50, current(s).y - 19)
  assert.equal(loanSpot(s).valid, false)
  assert.equal(launch(s), false)
  assert.equal(remaining(s, 5), 1)
  aimAt(s, 505, 393)
  const q = loanSpot(s)
  assert.ok(q.valid)
  assert.ok(launch(s))
  assert.equal(s.ground.top(q.x), q.y)
  assert.equal(s.turn, 1)
  assert.equal(s.item, 0)
  assert.equal(remaining(s, 5), 0)
  assert.equal(setTool(s, 5), false)
  assert.equal(s.tosses[0], 0)
})

test('the clock cancels a held throw, rotates the roster and triggers high tide', () => {
  const s = fresh()
  const order = []
  for (let i = 1; i <= 6; i++) {
    order.push(current(s).id)
    assert.ok(charge(s))
    s.turnTime = DT
    advance(s, t => t.turn > i)
    assert.equal(s.charging, false)
    assert.equal(s.tosses[0] + s.tosses[1], 0)
  }
  assert.deepEqual(order, [1, 4, 2, 5, 0, 3])
  assert.equal(s.water, SEA - s.map.rise)
  assert.ok(s.coffee.length > 0)
  const mug = s.coffee[0], c = current(s)
  c.hp = 63
  Object.assign(mug, { x: c.x, y: c.y })
  tick(s)
  assert.equal(c.hp, 87)
  tick(s)
  assert.equal(c.hp, 87)
})

test('the same tide can take both teams out, producing a draw', () => {
  const s = fresh()
  s.targetWater = s.water = 372
  s.phase = 'tide'
  advance(s, t => t.phase === 'over')
  assert.equal(s.winner, -1)
  assert.equal(s.events.filter(e => e.type === 'end').length, 1)
  for (let i = 0; i < 80; i++) tick(s)
  assert.equal(s.events.filter(e => e.type === 'end').length, 1)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { ARENAS, current, DT, ITEMS, jump, launch, ready, setTool, startMatch, tick, totals } from '../src/model.js'
import { botInput, plan } from '../src/bot.js'

// Drive both teams through the ordinary input and fixed-step APIs. The two
// sides can use different strategies but always share the same model.
function play(arena, seed, player, board = arena) {
  const match = startMatch({ arena, seed, local: true, campaign: true })
  let lastTurn = 0
  while (match.phase !== 'over') {
    const who = current(match).side ? board : player
    let controls = {}
    if (typeof who === 'number') {
      match.difficulty = who
      controls = botInput(match)
    } else if (ready(match) && who !== 'idle') {
      if (who === 'jumper' && match.turn !== lastTurn) {
        lastTurn = match.turn
        setTool(match, (match.turn + seed) % 5)
        jump(match, match.turn % 4 === 1 ? 1 : -1, seed % 2 === 0)
      } else {
        launch(match)
      }
    }
    tick(match, controls)
    if (match.time > 2400 || match.turn > 80) {
      assert.fail('Stalled match ' + JSON.stringify({ arena, seed, player, board, turn: match.turn, phase: match.phase }))
    }
    if (!match.events.length) continue
    for (const c of match.crabs) {
      assert.ok(Number.isFinite(c.x) && Number.isFinite(c.y))
      assert.ok(c.hp >= 0 && c.hp <= 100)
    }
    match.events.length = 0
  }
  assert.ok(totals(match, 0) === 0 || totals(match, 1) === 0)
  assert.equal(match.winner, totals(match, 0) ? 0 : totals(match, 1) ? 1 : -1)
  for (const side of match.stocks) assert.ok(side.every(count => count >= 0))
  return match
}

test('repeating a seed with unchanged inputs reproduces decisions and terrain', () => {
  const a = play(1, 519, 1), b = play(1, 519, 1)
  assert.deepEqual(a.ledger, b.ledger)
  assert.deepEqual(a.ground.ops, b.ground.ops)
  assert.equal(a.winner, b.winner)
})

test('planning does not change hit points, terrain, wind or stock and respects scarcity', () => {
  for (const [arena] of ARENAS.entries()) {
    const s = startMatch({ arena, seed: 70 + arena, difficulty: 2 })
    s.stocks[0].fill(0, 1)
    const wind = s.wind
    const action = plan(s)
    assert.equal(action.item, 0)
    assert.ok(action.angle >= -70 && action.angle <= 88)
    assert.ok(action.power >= 5 && action.power <= 100)
    assert.equal(s.wind, wind)
    assert.deepEqual(s.ground.ops, [])
    assert.deepEqual(s.stocks[0], ITEMS.map((item, i) => i ? 0 : item.price))
    assert.ok(s.crabs.every(c => c.hp === 100))
    assert.equal(s.ledger.length, 0)
  }
})

test('timed matches finish for passive, first-tap and jumping players on every map', () => {
  for (const [arena] of ARENAS.entries()) {
    for (const player of ['idle', 'tap', 'jumper']) {
      const match = play(arena, 101 + arena, player)
      assert.ok(match.turn >= 2)
      if (player === 'idle') assert.equal(match.tosses[0], 0)
      else assert.ok(match.tosses[0] > 0)
    }
  }
})

test('an expert lands more shots than a novice across the campaign', () => {
  // Compare aggregate hit rates. Individual matches can go either way.
  const rate = difficulty => {
    let hits = 0, shots = 0
    for (const [arena] of ARENAS.entries()) {
      for (let seed = 1; seed <= 4; seed++) {
        const match = play(arena, seed, difficulty)
        hits += match.hits[0]
        shots += match.tosses[0]
      }
    }
    return hits / shots
  }
  assert.ok(rate(2) > rate(0))
})

test('a thin remnant of terrain supports the crab at its feet until removed', () => {
  const match = startMatch({ arena: 0 })
  const crab = current(match)
  const { x, y } = crab
  match.ground.cut(x, y + 26, 25)
  assert.ok(match.ground.solid(x, y))
  assert.equal(match.ground.solid(x, y + 1), false)
  const settled = crab.settle
  for (let i = 0; i < 10; i++) tick(match)
  assert.equal(crab.y, y)
  assert.ok(crab.settle > settled)
  match.ground.cut(x, y, 4)
  tick(match)
  assert.equal(crab.floor, false)
  assert.ok(crab.y > y)
})

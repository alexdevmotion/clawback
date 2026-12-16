import test from 'node:test'
import assert from 'node:assert/strict'
import { current, jump, tick, startMatch, DT } from '../src/model.js'

function crossing({ canopy, wind = 0, dir = 1 }) {
  const match = startMatch({ arena: 0, seed: 1 })
  const crab = current(match)
  match.wind = wind
  crab.x = dir ? 560 : 330
  crab.y = match.ground.top(crab.x)
  const origin = crab.x
  assert.ok(jump(match, dir))
  for (let i = 0; i < 36; i++) tick(match, { walk: dir })
  if (canopy) {
    assert.ok(jump(match))
    assert.ok(crab.gliding)
    assert.equal(jump(match), false)
  }
  for (let i = 0; i < 5 / DT && !crab.floor && crab.hp; i++) tick(match, { walk: dir })
  return { match, crab, dx: crab.x - origin }
}

test('the canopy trades time for lateral reach and closes on landing', () => {
  const normal = crossing({ canopy: false })
  const glide = crossing({ canopy: true })
  assert.ok(glide.match.time > normal.match.time)
  assert.equal(normal.crab.hp, 0)
  assert.ok(glide.dx > normal.dx)
  assert.equal(glide.crab.hp, 100)
  assert.ok(glide.crab.floor)
  assert.equal(glide.crab.gliding, false)
  assert.equal(glide.match.events.filter(e => e.type === 'canopy').length, 1)
})

test('crosswinds affect a deployed canopy', () => {
  const tail = crossing({ canopy: true, wind: 48, dir: 0 })
  const head = crossing({ canopy: true, wind: -48, dir: 0 })
  assert.ok(tail.dx > head.dx + 40)
})

test('there is no bailout during knockback or after a timeout', () => {
  const s = startMatch()
  const actor = current(s)
  assert.ok(jump(s))
  actor.launched = true
  assert.equal(jump(s), false)
  actor.launched = false
  s.turnTime = .001
  tick(s)
  assert.equal(jump(s), false)
})

test('a normal first jump settles beside a teammate with both on solid ground', () => {
  const match = startMatch({ arena: 0, seed: 1 })
  const crab = current(match)
  assert.ok(jump(match, 1))
  for (let i = 0; i < 2 / DT && !crab.floor; i++) tick(match, { walk: 1 })
  assert.ok(crab.floor)
  const teammate = match.crabs[2]
  assert.equal(crab.y, teammate.y)
  assert.ok(Math.abs(crab.x - teammate.x) >= 38)
  assert.ok(match.ground.solid(crab.x, crab.y))
})

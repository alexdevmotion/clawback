import test from 'node:test'
import assert from 'node:assert/strict'
import { assets, ctx, createCanvas } from '../scripts/snapshot.mjs'
import { current, preview } from '../src/model.js'
import { Game, readSettings } from '../src/game.js'
import { audio } from '../audio.js'

function create(storage) {
  const ui = new Game({ assets, audio, storage, makeCanvas: createCanvas, fullscreen: () => {}, seed: () => 144 })
  ui.render(ctx)
  return ui
}

function key(ui, code) { ui.keyDown(code); ui.keyUp(code) }
function advance(ui, seconds) { for (let i = 0; i < Math.round(seconds * 60); i++) ui.update(1 / 60) }
function point(ui, id) {
  ui.render(ctx)
  const b = ui.buttons.find(button => button.id === id)
  assert.ok(b, 'visible control ' + id)
  return [b.x + b.w / 2, b.y + b.h / 2]
}
function click(ui, id) {
  const xy = point(ui, id)
  ui.pointerDown(...xy)
  ui.pointerUp(...xy)
}

test('menus work with keyboard, chapter one teaches a full arc, and H returns to the game', () => {
  const ui = create()
  key(ui, 'Enter')
  assert.equal(ui.screen, 'story')
  ui.render(ctx)
  key(ui, 'Enter')
  assert.equal(ui.screen, 'play')
  assert.equal(ui.guideArc, true)
  const s = ui.match
  advance(ui, 0.5)
  const timer = s.turnTime
  key(ui, 'KeyH')
  advance(ui, 3.2)
  assert.equal(timer, s.turnTime)
  assert.equal(ui.modal, 'guide')
  key(ui, 'Escape')
  assert.equal(ui.modal, null)
  key(ui, 'ArrowUp')
  const angle = s.angle
  advance(ui, 0.16)
  assert.ok(s.angle > angle)
  key(ui, 'KeyE')
  assert.equal(s.item, 1)
  key(ui, 'Digit4')
  assert.equal(s.item, 3)
  key(ui, 'KeyF')
  assert.equal(s.facing, -1)
  key(ui, 'KeyF')
  key(ui, 'Digit1')
  key(ui, 'Space')
  advance(ui, 1 / 60)
  assert.equal(s.phase, 'flight')
  assert.equal(ui.settings.taught, true)
  assert.equal(s.ledger.length, 1)
})

test('drag to aim, cancel off-button and tap to toss in unscripted local play', () => {
  const ui = create()
  click(ui, 'local')
  click(ui, 'arena-1')
  click(ui, 'arc')
  click(ui, 'clock')
  click(ui, 'shuffle')
  click(ui, 'start')
  const s = ui.match
  assert.ok(s.local && !s.timed && s.shuffle && ui.guideArc)
  assert.equal(s.arena, 1)
  advance(ui, 48)
  assert.equal(s.turn, 1)
  const c = current(s)
  ui.pointerDown(c.x + 113, c.y - 128, 1)
  const power = s.power
  ui.pointerMove(c.x + 204, c.y - 166, 1)
  ui.pointerUp(c.x + 204, c.y - 166, 1)
  assert.ok(s.power > power)
  assert.ok(preview(s).length)
  const before = s.power
  ui.pointerDown(...point(ui, 'fire'), 2)
  advance(ui, 1.1)
  assert.notEqual(s.power, before)
  ui.pointerUp(101, 109, 2)
  assert.equal(s.power, before)
  assert.equal(s.charging, false)
  assert.equal(s.phase, 'aim')
  click(ui, 'fire')
  advance(ui, 7)
  assert.equal(s.turn, 2)
  assert.equal(current(s).side, 1)
})

test('a second touch can jump and glide while the first steers, and blur cancels input', () => {
  const ui = create()
  ui.start({ local: true })
  const s = ui.match, c = current(s)
  const right = point(ui, 'east')
  ui.pointerDown(...right, 1)
  advance(ui, 0.12)
  const jump = point(ui, 'jump')
  ui.pointerDown(...jump, 2)
  ui.pointerUp(...jump, 2)
  advance(ui, 0.25)
  ui.pointerDown(...jump, 2)
  ui.pointerUp(...jump, 2)
  assert.equal(c.gliding, true)
  ui.render(ctx)
  assert.ok(c.vx > 0)
  ui.blur(true)
  assert.equal(ui.modal, 'pause')
  assert.equal(ui.walkDir, 0)
  assert.equal(ui.pointers.size, 0)
  const elapsed = s.time
  ui.blur(false)
  advance(ui, 1)
  assert.equal(s.time, elapsed)
  click(ui, 'resume')
  advance(ui, 0.4)
  assert.ok(s.time > elapsed)
})

test('pause settings, chapter checkpoints and the ending survive a fresh session', () => {
  let saved = ''
  const storage = { getItem: () => saved, setItem: (_, value) => { saved = value } }
  const ui = create(storage)
  click(ui, 'story')
  for (let i = 0; i < 3; i++) {
    click(ui, 'mission')
    assert.equal(ui.match.arena, i)
    if (!i) {
      ui.keyDown('Space')
      advance(ui, 0.6)
      key(ui, 'Escape')
      assert.equal(ui.match.charging, false)
      click(ui, 'guide')
      click(ui, 'close')
      assert.equal(ui.modal, 'pause')
      click(ui, 'motion')
      click(ui, 'mute')
      click(ui, 'quit')
      click(ui, 'cancel')
      assert.equal(ui.modal, null)
      ui.keyUp('Space')
      assert.equal(ui.match.phase, 'aim')
    }
    // Exercise progress at the end of each battle. Separate simulation tests
    // cover the legal moves that lead to this exact elimination condition.
    ui.match.crabs.slice(3).forEach(c => { c.hp = 0 })
    ui.match.phase = 'resolve'
    advance(ui, 3.2)
    assert.equal(ui.screen, 'report')
    assert.equal(ui.settings.chapter, Math.min(2, i + 1))
    click(ui, 'next')
    assert.equal(ui.chapter, i + 1)
  }
  click(ui, 'home')
  const again = create(storage)
  assert.ok(again.settings.mute && again.settings.reduced && again.settings.finished)
  click(again, 'story')
  click(again, 'chapter-3')
  assert.equal(again.chapter, 3)
})

test('corrupt or unavailable save data is optional', () => {
  assert.equal(readSettings({ getItem() { throw Error('disabled') } }, true).reduced, true)
  assert.equal(readSettings({ getItem: () => 'oops' }, false).chapter, 0)
  assert.equal(readSettings({ getItem: () => '{"chapter":928,"mute":"no"}' }).chapter, 2)
  assert.equal(readSettings({ getItem: () => 'null' }).mute, false)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import { audio } from '../audio.js'
import { assets, ctx, createCanvas } from '../scripts/snapshot.mjs'
import { Game } from '../src/game.js'
import { plan } from '../src/bot.js'
import { centerY, current, rad, ready, CHAPTERS, WIDTH } from '../src/model.js'

// Play the same release path as a person. The pilot can look at the board and
// choose a move, but can act only through a key press or a pointer gesture.
test('a solo player can finish all three consecutive battles and reach the epilogue', () => {
  const values = new Map()
  const storage = {
    getItem: key => values.get(key),
    setItem: (key, value) => values.set(key, value),
  }
  let seed = 1186
  const announcements = []
  const game = new Game({ assets, audio, makeCanvas: createCanvas, storage, seed: () => ++seed,
    announce: text => announcements.push(text) })
  const press = code => { game.keyDown(code); game.keyUp(code) }
  const tap = (x, y) => { game.pointerDown(x, y); game.pointerUp(x, y) }
  const choose = id => {
    game.render(ctx)
    const target = game.buttons.find(b => b.id === id)
    assert.ok(target, 'Missing button ' + id + ' on ' + game.screen)
    tap(target.x + target.w / 2, target.y + target.h / 2)
  }
  choose('story')
  for (let chapter = 0; chapter < 3; chapter++) {
    assert.equal(game.screen, 'story')
    assert.equal(game.chapter, chapter)
    assert.ok(announcements.at(-1).includes(CHAPTERS[chapter].body))
    choose('mission')
    assert.equal(game.screen, 'play')
    const match = game.match
    let frames = 0
    while (game.screen === 'play') {
      assert.ok(++frames <= 7200, 'Chapter ' + (chapter + 1) + ' failed to finish')
      if (ready(match)) {
        const c = current(match)
        // Keep the pilot's calculations independent of random rolls in the match.
        const action = plan({ ...match, difficulty: 2, rng: () => 0.5 })
        press('Digit' + (action.item + 1))
        const dist = 32 + 2.85 * action.power
        const x = c.x + dist * Math.cos(rad(action.angle)) * action.facing
        const y = centerY(c) - dist * Math.sin(rad(action.angle))
        if (x > 0 && x < WIDTH && y > 96 && y < 690) tap(x, y)
        press('Space')
      }
      game.update(1 / 12)
    }
    assert.equal(game.screen, 'report')
    assert.equal(match.winner, 0)
    assert.ok(match.tosses.every(n => n > 0))
    choose('next')
  }
  assert.equal(game.screen, 'story')
  assert.equal(game.chapter, 3)
  assert.ok(announcements.at(-1).includes(CHAPTERS[3].body))
  assert.ok(JSON.parse(values.get('clawback.v1')).finished)
  choose('home')
  assert.equal(game.screen, 'title')
})

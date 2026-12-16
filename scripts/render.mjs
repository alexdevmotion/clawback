import { assets, ctx as g, save, createCanvas } from './snapshot.mjs'
import { Game } from '../src/game.js'
import { audio } from '../audio.js'
import { launch } from '../src/model.js'

const game = new Game({ assets, audio, makeCanvas: createCanvas, fullscreen: () => {}, seed: () => 144 })
const advance = t => { for (let i = 0; i < Math.round(t * 60); i++) game.update(1 / 60) }
async function shot(name, t = 0.3) {
  advance(t)
  game.render(g)
  await save(name)
}
await shot('title')
game.act('story')
for (let i = 0; i < 4; i++) {
  game.chapter = i
  game.settings.chapter = Math.max(game.settings.chapter, Math.min(i, 2))
  game.settings.finished = i === 3
  await shot('chapter-' + (i + 1))
}
game.act('solo')
await shot('setup')
game.act('local')
await shot('local')
game.act('guide')
await shot('guide')
game.act('close')
game.settings.finished = false
game.settings.chapter = 0
for (let i = 0; i < 3; i++) {
  game.start({ campaign: true, arena: i, difficulty: i })
  await shot('turn-' + i)
  await shot('game-' + i, 1.32)
  game.act('pause')
  await shot('pause-' + i)
  game.act('resume')
  launch(game.match)
  await shot('toss-' + i, 0.5)
  await shot('impact-' + i, 1.38)
  await shot('cpu-' + i, 1.8)
}
game.match.crabs.slice(3).forEach(c => { c.hp = 0 })
game.match.phase = 'resolve'
await shot('report', 3.2)
console.log('Visual checkpoints written to artifacts/')

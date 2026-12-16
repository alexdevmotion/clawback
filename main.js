import { audio } from './audio.js'
import { Game } from './src/game.js'
import { createPad } from './src/gamepad.js'
import { WIDTH, HEIGHT } from './src/model.js'

const stage = document.querySelector('#stage')
const canvas = document.querySelector('#canvas')
const announcer = document.querySelector('#announcer')
const controls = document.querySelector('#controls')
const g = canvas.getContext('2d', { alpha: false })
const makeCanvas = (w, h) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}

const imagePaths = {
  title: 'assets/title.webp',
  chapter1: 'assets/chapter1.webp',
  chapter2: 'assets/chapter2.webp',
  chapter3: 'assets/chapter3.webp',
  chapter4: 'assets/chapter4.webp',
}
const fontPaths = {
  Luckiest: 'assets/LuckiestGuy-Regular.ttf',
  Lilita: 'assets/LilitaOne-Regular.ttf',
  BarlowCondensed: 'assets/BarlowCondensed-ExtraBold.ttf',
  Barlow: 'assets/Barlow-Bold.ttf',
}

async function load() {
  const assets = {}
  await Promise.all([
    ...Object.entries(imagePaths).map(async ([name, url]) => {
      const img = new Image()
      img.src = url
      await img.decode()
      assets[name] = img
    }),
    ...Object.entries(fontPaths).map(async ([name, url]) => {
      const face = new FontFace(name, 'url(' + url + ')')
      document.fonts.add(await face.load())
    }),
  ])
  return assets
}

function run(assets) {
  let storage
  try { storage = localStorage } catch { /* Games still work without saving. */ }
  const fullscreen = document.fullscreenEnabled ? () => {
    const action = document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen()
    action.catch(() => {})
  } : null
  const game = new Game({
    assets, audio, storage, makeCanvas, fullscreen,
    announce: str => { announcer.textContent = str },
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
  })
  const pad = createPad(code => game.keyDown(code), code => game.keyUp(code), () => game.reset())
  let prev = performance.now(), oldControls = ''
  function resize() {
    // Limit expensive raster work on high-density phones without softening text
    // on normal desktop displays. All event coordinates stay in logical units.
    const ratio = Math.min(2, Math.max(1, canvas.clientWidth * devicePixelRatio / WIDTH))
    canvas.width = Math.round(WIDTH * ratio)
    canvas.height = Math.round(HEIGHT * ratio)
    g.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0)
  }
  function mirrorControls() {
    const key = game.buttons.map(b => b.id + ':' + b.label).join('|')
    if (key === oldControls) return
    oldControls = key
    controls.replaceChildren(...game.buttons.map(b => {
      const button = document.createElement('button')
      button.type = 'button'
      button.tabIndex = -1
      button.textContent = b.label
      button.onclick = () => {
        audio.unlock()
        if (!game.buttons.some(visible => visible.id === b.id)) return
        if (b.id === 'west' || b.id === 'east' || b.id === 'power') {
          // A virtual click takes one small step, like holding the button briefly.
          const code = b.id === 'power' ? 'ArrowRight' : b.id === 'west' ? 'KeyA' : 'KeyD'
          game.keyDown(code)
          setTimeout(() => game.keyUp(code), 140)
        } else game.act(b.id)
      }
      return button
    }))
  }
  function frame(t) {
    pad(game.inMatch)
    game.update((t - prev) / 1000)
    prev = t
    game.render(g)
    mirrorControls()
    requestAnimationFrame(frame)
  }
  function point(e) {
    const r = canvas.getBoundingClientRect()
    return [(e.clientX - r.left) * WIDTH / r.width, (e.clientY - r.top) * HEIGHT / r.height]
  }
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0) return
    e.preventDefault()
    canvas.setPointerCapture(e.pointerId)
    game.pointerDown(...point(e), e.pointerId)
  })
  canvas.addEventListener('pointermove', e => {
    canvas.style.cursor = game.pointerMove(...point(e), e.pointerId)
  })
  canvas.addEventListener('pointerleave', () => { game.hover = null })
  canvas.addEventListener('pointerup', e => {
    game.pointerUp(...point(e), e.pointerId)
    if (e.pointerType === 'touch') game.hover = null
  })
  const cancel = e => game.pointerUp(0, 0, e.pointerId, true)
  canvas.addEventListener('pointercancel', cancel)
  canvas.addEventListener('lostpointercapture', cancel)
  canvas.addEventListener('contextmenu', e => e.preventDefault())
  const valid = code => /^(Key[ADWEFHPQM]|Digit[1-6]|Arrow(Left|Right|Up|Down)|Escape|Tab|Space|Enter)$/.test(code)
  window.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || !valid(e.code)) return
    e.preventDefault()
    if (!e.repeat) game.keyDown(e.code, e.shiftKey)
  })
  window.addEventListener('keyup', e => game.keyUp(e.code))
  window.addEventListener('blur', () => game.blur(true))
  window.addEventListener('focus', () => game.blur(document.hidden))
  document.addEventListener('visibilitychange', () => game.blur(document.hidden))
  canvas.addEventListener('pointerenter', () => { if (!document.hidden && document.hasFocus()) game.blur(false) })
  new ResizeObserver(resize).observe(stage)
  resize()
  game.render(g)
  stage.classList.add('ready')
  requestAnimationFrame(frame)
}

load().then(run).catch(error => {
  document.querySelector('#loading').textContent = 'The artwork could not load. Reopen the offline edition or run npm start in the project folder.'
  console.error(error)
})

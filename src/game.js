import {
  DT, WIDTH, ITEMS, TEAMS, CHAPTERS, clamp, startMatch, current, tick, charge, release,
  cancelCharge, isBot, aimAt, aims, jump, setTool, remaining,
} from './model.js'
import { botInput } from './bot.js'
import { Scene } from './world.js'
import { Effects, paintBattle } from './fx.js'
import { style } from './paint.js'
import { titleScreen, setupScreen, storyScreen, modal, report } from './menu.js'
import { paintHud } from './hud.js'

const STORE = 'clawback.v1'
const contains = (b, x, y) => b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h
const arrow = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
const defaults = { mute: false, reduced: false, taught: false, assist: false, chapter: 0, finished: false }

export function readSettings(storage, reduced) {
  let saved
  try { saved = JSON.parse(storage?.getItem(STORE) || '{}') } catch { saved = {} }
  const settings = { ...defaults, reduced: !!reduced }
  for (const [k, v] of Object.entries(defaults)) if (typeof saved?.[k] === typeof v) settings[k] = saved[k]
  settings.chapter = clamp(settings.chapter | 0, 0, 2)
  return settings
}

export class Game {
  constructor({ assets, audio, makeCanvas, storage, fullscreen, reduced, announce = () => {}, seed = () => Date.now() }) {
    this.assets = assets
    this.makeCanvas = makeCanvas
    this.audio = audio
    this.storage = storage
    this.settings = readSettings(storage, reduced)
    this.seed = seed
    this.announce = announce
    this.fullscreen = fullscreen
    this.canFullscreen = !!fullscreen
    this.time = 0
    this.age = 0
    this.buttons = []
    this.thumbs = []
    this.pointers = new Map()
    this.down = new Set()
    this.focus = null
    this.hover = null
    this.screen = 'title'
    this.modal = null
    this.modalAge = 0
    this.hidden = false
    this.chapter = this.settings.chapter
    this.arena = 0
    this.local = false
    this.difficulty = 1
    this.timed = true
    this.shuffle = false
    this.taps = new Map()
    this.audio.mute(this.settings.mute)
    this.audio.music('menu')
  }

  save() {
    try { this.storage?.setItem(STORE, JSON.stringify(this.settings)) } catch { /* Optional, including file:// and private windows. */ }
  }

  get inMatch() { return this.screen === 'play' && !this.modal }
  get guideArc() {
    if (this.arcOverride !== null && this.arcOverride !== undefined) return this.arcOverride
    return this.settings.assist || (this.match?.campaign && this.match.arena === 0)
  }
  held(code) { return this.down.has(code) || (this.taps.get(code) || 0) > 0 }
  get walkDir() {
    const held = id => Array.from(this.pointers.values()).some(p => p.hold === id)
    return Number(this.held('KeyD') || held('east')) - Number(this.held('KeyA') || held('west'))
  }

  reset() {
    this.down.clear()
    this.taps.clear()
    this.pointers.clear()
    if (this.match) cancelCharge(this.match)
  }
  blur(hidden) {
    this.hidden = hidden
    if (hidden) {
      this.reset()
      if (this.inMatch && this.match.phase !== 'over') this.show('pause')
    }
    this.audio.pause(hidden || !!this.modal)
  }
  clearUI() {
    this.buttons = []
    this.focus = this.hover = null
    this.reset()
  }

  go(screen) {
    this.clearUI()
    this.modal = null
    this.screen = screen
    this.age = 0
    this.audio.pause(this.hidden)
    if (screen !== 'play' && screen !== 'report') {
      this.scene = this.fx = this.match = null
      this.audio.music('menu')
    }
    if (screen === 'story') {
      const part = CHAPTERS[this.chapter]
      const section = this.chapter === 3 ? 'Epilogue.' : 'Chapter ' + (this.chapter + 1) + '.'
      this.announce([section, part.title, part.speaker, part.line, part.body, part.tip].join(' '))
    } else this.announce(screen)
  }
  show(name) {
    this.clearUI()
    if (name === 'guide') this.underGuide = this.modal
    this.modal = name
    this.modalAge = 0
    this.audio.pause(!!name || this.hidden)
    if (name === 'guide') {
      this.announce('Field guide. A and D move. W jumps, then W opens the parachute. Q backflips. ' +
        'Use up and down to aim, left and right for power, and F to turn. Press 1 to 6 to pick a tool. ' +
        'Tap Space to toss or hold to charge. H closes the guide.')
    } else if (name) this.announce(name)
  }
  start(options) {
    this.go('play')
    this.match = startMatch({ seed: this.seed(), ...options })
    this.scene = new Scene(this.makeCanvas, this.match)
    this.fx = new Effects(this.match.seed)
    this.arcOverride = null
    this.acc = 0
    this.tipTime = 0
    this.aimed = false
    this.audio.music('game')
    this.drain()
  }
  close() {
    if (this.modal === 'guide') this.show(this.underGuide || null)
    else if (this.modal === 'quit' || this.modal === 'restart') this.show('pause')
    else if (this.modal === 'pause') this.show(null)
    else if (this.screen === 'play') this.show('pause')
    else if (this.screen !== 'title') this.go('title')
  }
  toggleMute() {
    this.settings.mute = !this.settings.mute
    this.audio.mute(this.settings.mute)
    this.save()
  }
  select(i) {
    if (!aims(this.match) || !setTool(this.match, i)) return
    this.audio.sfx('select')
    this.tipTime = 2.6
    this.announce(ITEMS[i].name + '. ' + ITEMS[i].desc)
  }

  act(id) {
    if (!id) return
    const s = this.match
    if (id !== 'mute' && !id.startsWith('item-')) this.audio.sfx('click')
    if (id.startsWith('arena-')) this.arena = Number(id.slice(-1))
    else if (id.startsWith('item-')) this.select(Number(id.slice(-1)))
    else if (id.startsWith('chapter-')) {
      this.chapter = Number(id.slice(-1))
      this.go('story')
    } else switch (id) {
      case 'story':
        this.chapter = this.settings.finished ? 0 : this.settings.chapter
        this.go('story')
        break
      case 'solo':
      case 'local':
        this.local = id === 'local'
        this.go('setup')
        break
      case 'setup': this.go('setup'); break
      case 'mission':
        this.start({ campaign: true, arena: this.chapter, difficulty: this.chapter, timed: true })
        break
      case 'start':
        this.start({ arena: this.arena, local: this.local, difficulty: this.difficulty, timed: this.timed, shuffle: this.shuffle })
        break
      case 'next':
        this.chapter = s.arena + 1
        this.go('story')
        break
      case 'home': this.go('title'); break
      case 'difficulty': this.difficulty = (this.difficulty + 1) % 3; break
      case 'clock': this.timed = !this.timed; break
      case 'shuffle': this.shuffle = !this.shuffle; break
      case 'arc': {
        const value = !(s ? this.guideArc : this.settings.assist)
        if (s) this.arcOverride = value
        this.settings.assist = value
        this.save()
        break
      }
      case 'motion': this.settings.reduced = !this.settings.reduced; this.save(); break
      case 'mute': this.toggleMute(); break
      case 'full': this.fullscreen?.(); break
      case 'back': case 'close': this.close(); break
      case 'guide': this.show('guide'); break
      case 'quit': case 'restart': case 'pause': this.show(id); break
      case 'resume': case 'cancel': this.show(null); break
      case 'confirm': if (this.modal === 'quit') { this.go('title'); break }
        // Fall through: a restart preserves the current board and wind sequence.
      case 'retry': {
        const { arena, campaign, local, difficulty, timed, shuffle } = s
        this.start({ arena, campaign, local, difficulty, timed, shuffle, ...(id === 'confirm' ? { seed: s.seed } : {}) })
        break
      }
      case 'face':
        if (aims(s) && !s.charging) {
          s.facing *= -1
          current(s).face = s.facing
          this.aimed = true
        }
        break
      case 'fire': if (charge(s)) release(s); break
      case 'jump': case 'flipJump':
        if (!isBot(s)) jump(s, this.walkDir, id === 'flipJump')
        break
    }
  }

  drain() {
    const s = this.match
    for (const e of s.events) {
      this.fx.event(s, e, this.audio, this.settings.reduced)
      if (e.type === 'turn') {
        this.reset()
        this.tipTime = 0
        const wind = s.wind ? Math.abs(s.wind) + (s.wind < 0 ? ' left.' : ' right.') : 'calm.'
        this.announce(TEAMS[current(s).side].name + ', ' + current(s).name + ' to play. Wind ' + wind)
      } else if (e.type === 'launch' && !this.settings.taught && !isBot(s)) {
        this.settings.taught = true
        this.save()
      } else if (e.type === 'end') {
        if (s.campaign && s.winner === 0) {
          this.settings.chapter = Math.max(this.settings.chapter, Math.min(2, s.arena + 1))
          if (s.arena === 2) this.settings.finished = true
          this.save()
        }
        this.announce(s.winner < 0 ? 'Draw' : TEAMS[s.winner].name + ' wins')
      }
    }
    s.events.length = 0
  }

  update(dt) {
    dt = clamp(dt, 0, 0.1)
    if (this.hidden) return
    this.time += dt
    this.modalAge += dt
    if (this.modal) return
    this.age += dt
    if (this.screen !== 'play') return
    this.tipTime -= dt
    this.fx.step(dt, this.match)
    if (this.fx.freeze > 0) return
    const s = this.match
    this.acc += dt
    while (this.acc >= DT) {
      const input = isBot(s) ? botInput(s) : {
        walk: this.walkDir,
        pitch: Number(this.held('ArrowUp')) - Number(this.held('ArrowDown')),
        power: Number(this.held('ArrowRight')) - Number(this.held('ArrowLeft')),
      }
      for (const [key, duration] of this.taps) {
        if (duration <= DT) this.taps.delete(key)
        else this.taps.set(key, duration - DT)
      }
      tick(s, input)
      this.drain()
      this.acc -= DT
      if (s.phase === 'over' && s.phaseTime >= 1.7) { this.go('report'); return }
      if (this.fx.freeze > 0) { this.acc = 0; break }
    }
  }

  // UI and input use one set of hit targets, generated from the same layout on
  // every draw. These labels also drive a semantic, keyboard-readable menu.
  hit(id, label, x, y, w, h, hold = '') {
    if (this.blocked) return 'idle'
    this.buttons.push({ id, label, x, y, w, h, hold })
    if (Array.from(this.pointers.values()).some(p => p.id === id)) return 'down'
    return this.hover === id || this.focus === id ? 'hot' : 'idle'
  }
  target(x, y) { return this.buttons.findLast(b => contains(b, x, y)) }

  render(g) {
    style(g)
    this.buttons = []
    this.blocked = !!this.modal
    g.save()
    if (this.screen === 'title') titleScreen(g, this)
    else if (this.screen === 'setup') setupScreen(g, this)
    else if (this.screen === 'story') storyScreen(g, this)
    else {
      paintBattle(g, this)
      if (this.screen === 'report') report(g, this)
      else paintHud(g, this)
    }
    if (this.modal) { this.blocked = false; modal(g, this) }
    g.restore()
  }

  pointerDown(x, y, pointer = 0) {
    this.audio.unlock()
    this.focus = null
    const btn = this.target(x, y)
    if (!btn) {
      if (this.inMatch && aims(this.match) && x >= 0 && x <= WIDTH && y > 96 && y < 690) {
        this.pointers.set(pointer, { id: 'aim', hold: 'aim' })
        this.drag('aim', x, y)
      }
      return
    }
    this.pointers.set(pointer, btn)
    if (btn.hold === 'fire') charge(this.match)
    else if (btn.hold === 'jump' || btn.hold === 'flipJump') this.act(btn.id)
    else if (btn.hold === 'power') this.drag('power', x, y)
    else if (btn.hold === 'east' || btn.hold === 'west') this.taps.set(btn.hold === 'east' ? 'KeyD' : 'KeyA', 0.055)
  }

  drag(kind, x, y) {
    if (!this.inMatch || !aims(this.match)) return
    if (kind === 'aim') aimAt(this.match, x, y)
    else if (kind === 'power' && !this.match.charging) this.match.power = clamp((x - 783) / 3.4, 5, 100)
    this.aimed = true
  }
  pointerMove(x, y, pointer = 0) {
    const btn = this.pointers.get(pointer)
    if (btn?.hold === 'aim' || btn?.hold === 'power') { this.drag(btn.hold, x, y); return 'crosshair' }
    const target = this.target(x, y)
    if (target?.id !== this.hover) {
      this.hover = target?.id || null
      if (this.hover) { this.audio.sfx('hover', 0.6); this.focus = null }
    }
    if (target) return 'pointer'
    return this.inMatch && aims(this.match) && y > 96 && y < 690 ? 'crosshair' : 'default'
  }
  pointerUp(x, y, pointer = 0, cancelled = false) {
    const btn = this.pointers.get(pointer)
    this.pointers.delete(pointer)
    if (!btn) return
    if (btn.hold === 'fire') {
      if (!cancelled && contains(btn, x, y)) release(this.match)
      else cancelCharge(this.match)
    } else if (!btn.hold && !cancelled && contains(btn, x, y) && this.buttons.some(b => b.id === btn.id)) this.act(btn.id)
  }

  preferred() {
    if (this.modal) return this.modal === 'guide' ? 'close' : this.modal === 'pause' ? 'resume' : 'cancel'
    if (this.screen === 'title') return 'story'
    if (this.screen === 'setup') return 'start'
    if (this.screen === 'story') return this.chapter === 3 ? 'home' : 'mission'
    if (this.screen === 'report') return this.match.campaign && this.match.winner === 0 ? 'next' : 'retry'
    return null
  }
  moveFocus(delta) {
    const list = this.buttons
    if (!list.length) return
    let index = list.findIndex(b => b.id === this.focus)
    if (index === -1) index = list.findIndex(b => b.id === this.preferred())
    else index += delta
    this.focus = list[(Math.max(index, -1) + list.length) % list.length].id
    this.hover = null
    this.announce(list.find(b => b.id === this.focus).label)
    this.audio.sfx('hover')
  }

  keyDown(code, shift = false) {
    this.audio.unlock()
    if (this.down.has(code)) return
    this.down.add(code)
    if (code === 'KeyM') { this.toggleMute(); return }
    if (code === 'Escape' || code === 'KeyP') { this.close(); return }
    if (code === 'KeyH') { this.modal === 'guide' ? this.close() : this.show('guide'); return }
    if (!this.inMatch) {
      if (arrow.includes(code) || code === 'Tab') {
        this.moveFocus(['ArrowUp', 'ArrowLeft'].includes(code) || shift ? -1 : 1)
      } else if (code === 'Enter' || code === 'Space') {
        const id = this.focus || this.preferred()
        if (this.buttons.some(b => b.id === id)) this.act(id)
      }
      return
    }
    const s = this.match
    if (isBot(s)) return
    if (code === 'KeyA' || code === 'KeyD') this.taps.set(code, 0.055)
    if (code === 'KeyW' || code === 'KeyQ') this.act(code === 'KeyQ' || shift ? 'flipJump' : 'jump')
    if (!aims(s)) return
    if (arrow.includes(code)) { this.aimed = true; this.taps.set(code, 0.018) }
    else if (code === 'Space') charge(s)
    else if (code === 'KeyF') this.act('face')
    else if (/^Digit[1-6]$/.test(code)) this.select(Number(code.at(-1)) - 1)
    else if (code === 'KeyE' || code === 'Tab') {
      for (let i = 1; i < 7; i++) {
        const next = (s.item + (shift ? -i : i) + 6) % 6
        if (remaining(s, next)) { this.select(next); break }
      }
    }
  }
  keyUp(code) {
    if (!this.down.delete(code)) return
    if (code === 'Space' && this.inMatch) release(this.match)
  }
}

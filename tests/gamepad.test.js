import test from 'node:test'
import assert from 'node:assert/strict'
import { bindings, createPad } from '../src/gamepad.js'

function pad(button = -1, axes = []) {
  return { index: 0, connected: true, mapping: 'standard', axes,
    buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: i === button })) }
}

test('standard gamepad keeps movement and aim independent and ignores stick drift', () => {
  assert.deepEqual([...bindings(pad(-1, [.16, -.23, 0, .1]), true)], [])
  assert.deepEqual([...bindings(pad(5, [-1, 0, .8, -.9]), true)], ['KeyA', 'KeyE', 'ArrowUp', 'ArrowRight'])
  assert.deepEqual([...bindings(pad(0, [0, -1]), false)], ['ArrowUp', 'Enter'])
})

test('confirm cannot fire a shot across scenes and disconnect cancels charging', () => {
  const events = []
  let current = pad(0)
  const properties = ['navigator', 'document'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)])
  try {
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { getGamepads: () => [current] } })
    Object.defineProperty(globalThis, 'document', { configurable: true, value: { hasFocus: () => true } })
    const poll = createPad(k => events.push('+' + k), k => events.push('-' + k), () => events.push('cancel'))
    poll(false)
    poll(true)
    poll(true)
    assert.deepEqual(events, ['+Enter', 'cancel'])
    current = pad()
    poll(true)
    current = pad(0)
    poll(true)
    poll(true)
    current = null
    poll(true)
    assert.deepEqual(events, ['+Enter', 'cancel', '+Space', 'cancel'])
    current = pad()
    poll(true)
    current = pad(0)
    poll(true)
    current = pad()
    poll(true)
    assert.deepEqual(events.slice(-2), ['+Space', '-Space'])
  } finally {
    for (const [k, descriptor] of properties) {
      if (descriptor) Object.defineProperty(globalThis, k, descriptor)
      else delete globalThis[k]
    }
  }
})

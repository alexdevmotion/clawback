// Treat a standard gamepad as a shared controller. A held confirm button must
// never turn into a throw when the briefing gives way to a live turn.
export function bindings(pad, inMatch) {
  const keys = new Set()
  const pressed = i => pad.buttons[i]?.pressed
  const axis = i => pad.axes[i] || 0
  const push = (condition, name) => { if (condition) keys.add(name) }

  if (inMatch) {
    push(axis(0) < -.38, 'KeyA')
    push(axis(0) > .38, 'KeyD')
    push(pressed(2), 'KeyW')
    push(pressed(3), 'KeyQ')
    push(pressed(5), 'KeyE')
    push(pressed(4), 'KeyH')
  }
  push(pressed(12) || axis(3) < -.48 || (!inMatch && axis(1) < -.48), 'ArrowUp')
  push(pressed(13) || axis(3) > .48 || (!inMatch && axis(1) > .48), 'ArrowDown')
  push(pressed(14) || axis(2) < -.48 || (!inMatch && axis(0) < -.48), 'ArrowLeft')
  push(pressed(15) || axis(2) > .48 || (!inMatch && axis(0) > .48), 'ArrowRight')
  push(pressed(0), inMatch ? 'Space' : 'Enter')
  push(pressed(1), inMatch ? 'KeyF' : 'Escape')
  push(pressed(8), 'KeyM')
  push(pressed(9), 'Escape')
  return keys
}

export function createPad(down, up, cancel) {
  let held = new Set(), live = null, waitForRelease = false, device = null
  const reset = () => {
    if (held.size) cancel()
    held.clear()
    waitForRelease = true
    device = null
  }
  const read = () => {
    // Embedded contexts can disable Gamepad API access entirely.
    try { return navigator.getGamepads() } catch { return [] }
  }
  return function poll(inMatch) {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return
    if (document.hidden || !document.hasFocus()) {
      if (device !== null) reset()
      return
    }
    const pads = read()
    if (device !== null && !pads[device]?.connected) {
      reset()
      return
    }
    const pad = device === null
      ? Array.from(pads).find(p => p?.connected && p.mapping === 'standard')
      : pads[device]
    if (!pad) return
    device = pad.index
    const next = bindings(pad, inMatch)
    if (live !== null && live !== inMatch && (held.size || next.size)) {
      if (held.size) cancel()
      held.clear()
      waitForRelease = true
    }
    live = inMatch
    if (waitForRelease) {
      if (!next.size) waitForRelease = false
      return
    }
    for (const code of held) if (!next.has(code)) up(code)
    for (const code of next) if (!held.has(code)) down(code)
    held = next
  }
}

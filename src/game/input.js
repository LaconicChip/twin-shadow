// 输入层。对外是一个 InputSource 抽象：键盘映射到统一动作枚举，后续接手柄只需再实现一个 Source。
// 约定：
//   held(charId) 返回持续按住的状态 { left, right, crouch }
//   onAction(action, charId, down) 在按下 / 松开沿触发
import { ACTIONS, KEYMAP } from './constants.js'

const HOLD_ACTIONS = { left: ACTIONS.LEFT, right: ACTIONS.RIGHT, crouch: ACTIONS.CROUCH }
const EDGE_ACTIONS = { jump: ACTIONS.JUMP, act: ACTIONS.ACT, push: ACTIONS.PUSH }

export function createInputState() {
  return {
    A: { left: false, right: false, crouch: false },
    B: { left: false, right: false, crouch: false },
  }
}

export function makeKeyboardSource(target) {
  const state = createInputState()
  const listeners = []
  const downCodes = new Set()
  const codeToAction = {}
  for (const charId of Object.keys(KEYMAP)) {
    for (const [name, code] of Object.entries(KEYMAP[charId])) codeToAction[code] = [charId, name]
  }

  function fire(action, charId, down) {
    for (const fn of listeners) fn(action, charId, down)
  }

  function onKeyDown(e) {
    if (e.code === 'Tab') {
      e.preventDefault()
      if (!downCodes.has('Tab')) fire(ACTIONS.SWITCH, null, true)
      downCodes.add('Tab')
      return
    }
    const mapped = codeToAction[e.code]
    if (!mapped) return
    e.preventDefault()
    if (e.repeat || downCodes.has(e.code)) return
    downCodes.add(e.code)
    const [charId, name] = mapped
    if (HOLD_ACTIONS[name]) {
      state[charId][name] = true
      fire(HOLD_ACTIONS[name], charId, true)
    } else if (EDGE_ACTIONS[name]) {
      fire(EDGE_ACTIONS[name], charId, true)
    }
  }

  function onKeyUp(e) {
    const mapped = codeToAction[e.code]
    downCodes.delete(e.code)
    if (e.code === 'Tab') return
    if (!mapped) return
    const [charId, name] = mapped
    if (HOLD_ACTIONS[name]) {
      state[charId][name] = false
      fire(HOLD_ACTIONS[name], charId, false)
    } else if (EDGE_ACTIONS[name]) {
      fire(EDGE_ACTIONS[name], charId, false)
    }
  }

  // 窗口失焦时清空按住状态，避免切窗后角色一直往前走。
  function onBlur() {
    for (const charId of Object.keys(state)) {
      for (const k of Object.keys(state[charId])) {
        if (state[charId][k]) {
          state[charId][k] = false
          fire(HOLD_ACTIONS[k], charId, false)
        }
      }
    }
    downCodes.clear()
  }

  const source = {
    kind: 'keyboard',
    held(charId) {
      return state[charId]
    },
    onAction(fn) {
      listeners.push(fn)
      return () => {
        const i = listeners.indexOf(fn)
        if (i >= 0) listeners.splice(i, 1)
      }
    },
    attach() {
      target.addEventListener('keydown', onKeyDown)
      target.addEventListener('keyup', onKeyUp)
      target.addEventListener('blur', onBlur)
    },
    detach() {
      target.removeEventListener('keydown', onKeyDown)
      target.removeEventListener('keyup', onKeyUp)
      target.removeEventListener('blur', onBlur)
      onBlur()
    },
    clearInput() {
      onBlur()
    },
  }
  return source
}

// 兼容实现计划 4.3 的函数式签名：initInput(onAction) / clearInput()
let shared = null
export function initInput(onAction, target = globalThis.window) {
  if (!shared) {
    shared = makeKeyboardSource(target)
    shared.attach()
  }
  return shared.onAction(onAction)
}
export function clearInput() {
  if (shared) shared.clearInput()
}
export function getInput() {
  return shared
}

// 玩法丰富层 F1~F7。只加笑点，不改通关目标，不卡单人路径。
import { RULES } from './constants.js'
import { hasPlates } from './mechanics.js'

export function initRich(scene) {
  const tags = scene.level.richLayer || []
  scene.rich = {
    tags,
    reversed: false,
    reverseT: 0,
    item: null,
    itemRespawn: 0,
  }
  if (tags.includes('F5')) spawnItem(scene)
  return scene.rich
}

// F4 规则反转：只作用于带同步板的关卡，低档关不触发。每局最多 1 次，持续 6 秒。
export function canReverse(scene) {
  return scene.level.difficulty !== '低' && hasPlates(scene) && (scene.level.richLayer || []).length > 0
}

export function startReverse(scene) {
  if (!canReverse(scene) || scene.rich.reversed) return false
  scene.rich.reversed = true
  scene.rich.reverseT = RULES.reverseTime
  scene.mech.reversed = true
  scene.emit({ type: 'reverse', on: true })
  return true
}

// F1 互坑轻推：靠近队友按推键，把对方推开 60px。仅位移，不造成失败。
export function tryPush(scene, a) {
  if (a.state !== 'normal' || a.stun > 0 || a.pushCd > 0) return
  const other = scene.actors.find((o) => o !== a)
  if (other.state !== 'normal' && other.state !== 'swing') return
  if (Math.abs(other.x - a.x) > 80 || Math.abs(other.y - a.y) > 100) return
  a.pushCd = RULES.pushCooldown
  if (other.state === 'swing') {
    // 把正在摆荡的人推离绳子
    other.state = 'normal'
    other.vx = a.facing * 160
    other.vy = 40
    other.onGround = false
    other.noFail = 1.5
    scene.emit({ type: 'pushed', id: other.id })
    return
  }
  const dir = other.x >= a.x ? 1 : -1
  other.pushed = { dir, t: 0.15 }
  other.stun = RULES.pushStun
  other.stunPose = null
  other.bang = 0.5
  other.noFail = 1.5 // 推落后只复活，不计失败
  other.holdingAnchor = false
  other.crouchLatch = false
  scene.sfx('bonk')
  scene.emit({ type: 'pushed', id: other.id, by: a.id })
}

function spawnItem(scene) {
  const seed = Math.random()
  scene.rich.item = {
    x: 320 + seed * 1280,
    y: 520 + Math.random() * 330,
    t: 0,
    kind: seed > 0.5 ? 'ink' : 'paper',
  }
}

export function updateRich(scene, dt) {
  const r = scene.rich
  if (!r) return
  if (r.reversed) {
    r.reverseT -= dt
    if (r.reverseT <= 0) {
      r.reversed = false
      scene.mech.reversed = false
      scene.emit({ type: 'reverse', on: false })
    }
  }
  // F5 干扰物：碰到后视野抖 0.5 秒，不致死
  if (r.tags.includes('F5')) {
    if (r.item) {
      r.item.t += dt
      r.item.dx = Math.sin(r.item.t * 1.3) * 26
      r.item.dy = Math.sin(r.item.t * 0.9) * 14
      for (const a of scene.actors) {
        if (a.state !== 'normal') continue
        if (Math.hypot(a.x - (r.item.x + r.item.dx), a.y - 48 - (r.item.y + r.item.dy)) < 56) {
          scene.emit({ type: 'glitch', id: a.id })
          r.item = null
          r.itemRespawn = 6
          break
        }
      }
    } else {
      r.itemRespawn -= dt
      if (r.itemRespawn <= 0) spawnItem(scene)
    }
  }
}

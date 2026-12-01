// 协作机制：拉一把（F6）与叠罗汉。
import { RULES } from './constants.js'

const ZERO = { left: false, right: false, crouch: false }

function releaseStack(a, partner) {
  a.stackRef = null
  a.stackT = 0
  partner.stackBase = false
  partner.stacked = false
}

// 叠罗汉：下方角色按蹲低键扎稳，上方角色从头顶落下即叠起——下方起身站直，整组高出 96px。
// 保持 2.5 秒后自动分开。在角色移动之后调用；prevY 是本帧移动前的脚底 y。
export function coopSupport(scene, a, prevY, dt) {
  const partner = scene.actors.find((o) => o !== a)
  const wasOn = a.stackRef === partner
  if (partner.state !== 'normal' || !partner.onGround || a.vy < 0) {
    if (wasOn) releaseStack(a, partner)
    return false
  }
  const held = scene.heldFor(partner)
  // 扎稳的条件：正在按蹲低键、单人切走时保持蹲低、或者已经叠起来（队友还站在头上）
  const stable = held.crouch || partner.crouchLatch || partner.stackBase
  if (!stable) {
    if (wasOn) releaseStack(a, partner)
    return false
  }
  const headTop = partner.y - partner.h
  const overlap = Math.min(a.x + a.w / 2, partner.x + partner.w / 2) - Math.max(a.x - a.w / 2, partner.x - partner.w / 2)
  // 已经站在头上时留出向上的余量：下方角色起身站直的那一帧，头顶会抬高 36px，队友要跟着一起抬上去
  const stay = wasOn && overlap >= 10 && a.y >= headTop - 14 && a.y <= headTop + 40
  const land = prevY <= headTop + 10 && a.y >= headTop - 2 && overlap >= 14
  if (!stay && !land) {
    if (wasOn) releaseStack(a, partner)
    return false
  }
  a.y = headTop
  a.vy = 0
  a.onGround = true
  a.ground = partner
  if (!wasOn) {
    scene.sfx('stack')
    scene.flashBoth(0.3)
    scene.emit({ type: 'stack', id: a.id })
  }
  a.stackRef = partner
  a.stackT += dt
  partner.stacked = true
  partner.stackBase = true
  if (a.stackT > RULES.stackLimit) {
    // 超时自动分开：向远离队友的一侧轻轻一送
    const dir = a.x >= partner.x ? 1 : -1
    a.x = partner.x + dir * 70
    a.vx = dir * 260
    a.vy = -260
    a.onGround = false
    a.ground = null
    releaseStack(a, partner)
    scene.sfx('split')
    scene.flashBoth(0.3)
    scene.emit({ type: 'stackSplit' })
  }
  return true
}

// 拉一把：双人模式专用。队友正处于坠落状态且距离 ≤90px 时，靠近按交互键把对方拉回平台内侧 120px。
// 返回 true 表示这次按键被「拉」吃掉，不再当作跳跃。
export function tryPull(scene, a) {
  if (scene.mode !== 'duo') return false
  if (a.pullCd > 0) return false
  const other = scene.actors.find((o) => o !== a)
  const near = Math.hypot(other.x - a.x, other.y - a.y) <= RULES.pullRange
  if (!near) return false
  a.pullCd = RULES.pullCooldown
  if (other.state === 'normal' && !other.onGround && other.vy > 0) {
    const dir = other.x >= a.x ? 1 : -1
    other.x = other.x - dir * 120
    other.y = a.y
    other.vy = 0
    other.vx = 0
    other.onGround = true
    other.ground = a.ground
    scene.slowmoT = 0.5 // F6 救援回放：慢镜 0.5 秒
    scene.sfx('pull')
    scene.sfx('clap')
    scene.flashBoth(0.3)
    scene.emit({ type: 'pull', by: a.id, id: other.id })
  } else {
    // 拉空：通用「背手定格」姿势 0.6 秒（非梗，不占梗预算）
    a.stun = 0.6
    a.stunPose = '背手定格'
    scene.sfx('block')
    scene.emit({ type: 'pullWhiff', id: a.id })
  }
  return true
}

export function zeroHeld() {
  return ZERO
}

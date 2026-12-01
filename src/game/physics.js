// 角色与地形的碰撞。角色用脚底中心点 (x, y) 表示，碰撞盒宽 w 高 h。
import { PHYS } from './constants.js'

// 地形块的类型 → 是否参与碰撞。动态块（桥、门、升降台等）由机关模块提供，带 oneWay 标记。
export function staticBlocks(level) {
  return (level.terrainBlocks || []).filter((b) => ['solid', 'inkpot', 'goal', 'float', 'ghost', 'oneway'].includes(b.type))
}

export function allBlocks(scene) {
  return scene.staticBlocks.concat(scene.dynBlocks)
}

// 某地形块对某角色是否可踩（用于虚影桥、虚实台等信息差机关）
export function blockStandable(block, actor, scene) {
  if (!block || !block.type) return true
  if (block.type === 'ghost') return actor.id === scene.reader
  if (block.type === 'float') {
    if (!block.real) return false
    // 实心台要等报位角色走近“读”过之后才踩得上；报位角色自己随时能踩
    return actor.id === scene.reader || !!(scene.mech && scene.mech.confirmed.has(block))
  }
  return true
}

export function overlapX(actor, b) {
  return actor.x + actor.w / 2 > b.x && actor.x - actor.w / 2 < b.x + b.w
}

export function overlaps(actor, b) {
  return overlapX(actor, b) && actor.y > b.y + 0.01 && actor.y - actor.h < b.y + b.h - 0.01
}

export function isOneWay(b) {
  return !!(b.oneWay || b.type === 'float' || b.type === 'ghost' || b.type === 'oneway')
}

// 头顶是否有足够空间站起来（低梁下松开蹲下时只保持蹲姿，不做位置修正）
export function canStand(scene, a) {
  const probe = { x: a.x, y: a.y, w: a.w, h: PHYS.actorH }
  for (const b of allBlocks(scene)) {
    if (isOneWay(b) || !blockStandable(b, a, scene)) continue
    if (overlaps(probe, b)) return false
  }
  return true
}

export function moveActor(scene, a, dt, opts = {}) {
  const blocks = allBlocks(scene)
  const hw = a.w / 2
  // --- 水平 ---
  a.x += a.vx * dt
  if (!opts.ghostX) {
    for (const b of blocks) {
      if (isOneWay(b) || !blockStandable(b, a, scene)) continue
      if (!overlaps(a, b)) continue
      if (a.vx > 0) a.x = b.x - hw
      else if (a.vx < 0) a.x = b.x + b.w + hw
      else a.x = a.x <= b.x + b.w / 2 ? b.x - hw : b.x + b.w + hw
      a.vx = 0
      a.blocked = true
    }
  }
  // --- 竖直 ---
  const prevY = a.y
  a.y += a.vy * dt
  a.onGround = false
  a.ground = null
  for (const b of blocks) {
    if (!blockStandable(b, a, scene)) continue
    if (!overlapX(a, b)) continue
    const top = b.y
    const bottom = b.y + b.h
    if (a.vy >= 0 && prevY <= top + 2 && a.y >= top && a.y <= bottom + 24) {
      a.y = top
      a.vy = 0
      a.onGround = true
      a.ground = b
    } else if (!isOneWay(b) && a.vy < 0 && prevY - a.h >= bottom - 2 && a.y - a.h <= bottom) {
      a.y = bottom + a.h
      a.vy = 0
    }
  }
  // 世界左右边界（长关卡按 level.worldWidth 扩展，默认还是 1920）
  if (a.x - hw < 0) {
    a.x = hw
    a.vx = Math.max(0, a.vx)
  }
  const worldRight = scene.worldW || 1920
  if (a.x + hw > worldRight) {
    a.x = worldRight - hw
    a.vx = Math.min(0, a.vx)
  }
}

// 站在移动平台上的角色跟着平台走（升降台、节奏滚筒、抬箱桥）
export function rideBlock(scene, block, dy, dx = 0) {
  if (!block) return
  for (const a of scene.actors) {
    if (a.state !== 'normal' || a.ground !== block) continue
    a.y += dy
    a.x += dx
    a.onGround = true
  }
}

// 角色是否正踩在某个矩形（压力板、机关等）上
export function stoodOn(actor, rect, pad = 8) {
  if (!actor.onGround) return false
  if (Math.abs(actor.y - rect.y) > pad) return false
  return actor.x + 10 > rect.x && actor.x - 10 < rect.x + rect.w
}

export function applyGravity(a, dt) {
  a.vy = Math.min(PHYS.maxFall, a.vy + PHYS.gravity * dt)
}

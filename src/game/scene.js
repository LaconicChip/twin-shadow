// 单关运行时。纯 JS、不依赖 Vue；Canvas 循环由 App.vue 驱动，场景对象不进响应式。
import { PHYS, RULES, ACTIONS, VIEW_W } from './constants.js'
import { createInputState } from './input.js'
import { staticBlocks, moveActor, applyGravity, overlapX, blockStandable, canStand, rideBlock } from './physics.js'
import { initMechanics, updateMechanics, mechInteract, mechGive, tryMerge, splitBall, swingRelease, tryGrabRope } from './mechanics.js'
import { tryPull, coopSupport } from './coop.js'
import { initRich, updateRich, tryPush } from './rich.js'
import { createParticles, emitParticles, updateParticles } from './particles.js'
import { playSound, playMotif, noteFail, resetFailStreak } from './audio.js'
import { linesFor } from '../data/meme.js'

const POSES = {
  fall: '湿纸摊平',
  spike: '背手负鼠',
  gadget: '背手负鼠',
  mergeBreak: '两个墨团对滚',
  offbeat: '墨点四溅',
  pushed: '狗熊哆嗦毛',
  flip: '背手负鼠',
  crush: '湿纸摊平',
}
const ZERO = { left: false, right: false, crouch: false }

const approach = (v, target, step) => (v < target ? Math.min(target, v + step) : Math.max(target, v - step))

// 通用移动平台：由地形数据 mover 驱动，可做升降台 / 摆渡 / 鼓点踏板
function initMovers(scene) {
  scene.movers = (scene.level.terrainBlocks || [])
    .filter((b) => b.type === 'mover')
    .map((b, i) => ({
      axis: b.axis || 'y',
      range: b.range || 80,
      speed: b.speed || 1,
      phase: b.phase || 0,
      t: 0,
      baseX: b.x,
      baseY: b.y,
      block: { x: b.x, y: b.y, w: b.w, h: b.h, oneWay: true, id: 'mover' + i, type: 'dyn', safe: true, label: b.label || '浮排' },
    }))
}
function updateMovers(scene, dt) {
  for (const mv of scene.movers || []) {
    mv.t += dt
    const off = Math.sin(mv.phase + mv.t * mv.speed) * mv.range
    const b = mv.block
    const nx = mv.axis === 'x' ? mv.baseX + off : b.x
    const ny = mv.axis === 'y' ? mv.baseY + off : b.y
    const dx = nx - b.x
    const dy = ny - b.y
    b.x = nx
    b.y = ny
    rideBlock(scene, b, dy, dx)
  }
}

function makeActor(id, spawn, skin) {
  const x = Array.isArray(spawn) ? spawn[0] : spawn.x
  const y = Array.isArray(spawn) ? spawn[1] : spawn.y
  return {
    id, skin: skin || 'doubao',
    x, y, w: PHYS.actorW, h: PHYS.actorH, vx: 0, vy: 0, facing: 1,
    onGround: true, ground: null, state: 'normal',
    crouch: false, crouchLatch: false, walkPhase: 0, stepT: 0, trailT: 0, animT: 0,
    jumpBuf: 0, jumpHeld: false, coyote: PHYS.coyote,
    holdingAnchor: false, pushing: false, carrying: false,
    deadT: 0, pose: null, stun: 0, stunPose: null,
    springT: 0, springCd: 0, tpT: 0, tpCooldown: 0, hangT: 0, hangBlock: null,
    flash: 0, inkFace: 0, hatLost: 0, bump: 0, bang: 0, jitter: 0, inPot: false,
    quip: null, quipT: 0, mergeIntent: 0, pushCd: 0, pullCd: 0, pushed: null,
    stackT: 0, stacked: false, stackBase: false, stackRef: null,
    carry: [], noFail: 0, willMiss: false, squash: 0, landT: 0, airborne: 0,
    morph: false, gripSide: null,
    spawn: { x, y }, safe: { x, y },
  }
}

export function createScene(level, opts = {}) {
  const scene = {
    level,
    mode: opts.mode === 'solo' ? 'solo' : 'duo',
    skins: opts.skins || { A: 'doubao', B: 'naiwa' },
    style: Array.isArray(level.artStyle) ? level.artStyle[0] : level.artStyle || 'ink',
    reader: (level.mechanismParams && level.mechanismParams.reader) || 'B',
    lines: linesFor(level.id),
    state: 'play',
    time: 0, fails: 0, switches: 0, cheerT: 0, banner: 0, slowmoT: 0, glitchT: 0, hitstop: 0,
    worldW: Math.max(VIEW_W, Number(level.worldWidth) || VIEW_W),
    camX: 0, camRenderX: 0,
    input: createInputState(),
    active: 'A',
    events: [],
    onEvent: null,
    particles: createParticles(),
    rng: opts.rng || Math.random,
  }
  scene.actors = [
    makeActor('A', level.spawn.A, scene.skins.A),
    makeActor('B', level.spawn.B, scene.skins.B),
  ]
  scene.staticBlocks = staticBlocks(level)
  scene.floatBlocks = (level.terrainBlocks || []).filter((b) => b.type === 'float')
  scene.dynBlocks = []
  initMovers(scene)
  const waters = (level.terrainBlocks || []).filter((b) => b.type === 'water')
  scene.waterY = waters.length ? Math.min(...waters.map((b) => b.y)) : null
  scene.killY = scene.waterY != null ? scene.waterY + 34 : 1080
  scene.spikes = (level.terrainBlocks || []).filter((b) => b.type === 'spike')
  initMechanics(scene)
  initRich(scene)
  scene.particles.style = scene.style

  const actor = (id) => scene.actors.find((a) => a.id === id)
  scene.actor = actor

  scene.emit = (ev) => {
    scene.events.push(ev)
    if (scene.events.length > 200) scene.events.splice(0, scene.events.length - 200)
    if (scene.onEvent) scene.onEvent(ev)
  }
  scene.sfx = (id, lvl) => playSound(id, lvl || 'trigger')
  scene.say = (a, line) => {
    a.quip = line.text
    a.quipT = 0.8
    scene.emit({ type: 'quip', id: a.id, text: line.text, meme: line.meme })
  }
  scene.isControlled = (a) => scene.mode === 'duo' || a.id === scene.active
  // 单人模式两人共用同一套按键：按键状态记在当前操控角色名下
  scene.heldFor = (a) => (scene.isControlled(a) ? scene.input[scene.mode === 'solo' ? scene.active : a.id] : ZERO)
  scene.flashBoth = (t) => {
    for (const a of scene.actors) a.flash = Math.max(a.flash, t)
  }

  // ---------- 失败 / 复活 / 重置 ----------
  scene.fail = (a, reason) => {
    if (scene.state !== 'play' || a.state === 'dead') return
    if (reason === 'fall' && (a.noFail > 0 || a.state === 'spring')) {
      respawn(scene, a)
      return
    }
    const map = level.failPoseMap || {}
    const pose = reason === 'pushed' ? POSES.pushed : map[reason] || POSES[reason] || '湿纸摊平'
    if (a.state === 'merged') splitBall(scene, false)
    if (a.morph) scene.mech.embodied = null
    a.morph = false
    a.state = 'dead'
    a.pose = pose
    a.deadT = 0.5
    a.vx = 0
    a.vy = 0
    a.holdingAnchor = false
    a.crouchLatch = false
    a.hangT = 0
    a.squash = 0
    for (const d of a.carry) {
      d.state = 'rest'
      d.x = d.ox
      d.y = d.oy
    }
    a.carry = []
    a.gripSide = null
    scene.fails++
    scene.hitstop = Math.max(scene.hitstop, RULES.hitstop)
    noteFail()
    scene.sfx(reason === 'fall' ? 'splash' : reason === 'offbeat' ? 'offbeat' : 'bonk')
    const fx = reason === 'fall' ? 'splash' : 'ink'
    emitParticles(scene.particles, fx, a.x, reason === 'fall' ? Math.min(a.y, scene.waterY || a.y) : a.y - 40, scene.style)
    scene.say(a, scene.lines.fail)
    playMotif(scene.lines.motifs.fail)
    scene.emit({ type: 'fail', id: a.id, reason, pose, fails: scene.fails })
  }

  scene.reset = () => {
    scene.fails = 0
    resetFailStreak()
    scene.banner = 1.2
    scene.camX = 0
    scene.camRenderX = 0
    for (const a of scene.actors) {
      Object.assign(a, makeActor(a.id, a.spawn, a.skin))
      a.safe = { ...a.spawn }
    }
    scene.active = 'A'
    initMovers(scene)
    initMechanics(scene)
    initRich(scene)
    scene.particles.list.length = 0
    scene.emit({ type: 'levelReset' })
  }

  // 复活点是否落在竹刺上（两侧留出角色半宽 + 余量，避免贴着刺尖复活）
  function hazardAtPosition(sc, x, y) {
    const hw = PHYS.actorW / 2 + 8
    for (const s of sc.spikes) {
      if (x + hw > s.x && x - hw < s.x + s.w && Math.abs(s.y - y) < 80) return true
    }
    return false
  }

  function groundAtPosition(sc, x, y) {
    const blocks = sc.staticBlocks.concat(sc.dynBlocks || [])
    return blocks.some((b) => b.type !== 'spike' && x + 10 > b.x && x - 10 < b.x + b.w && Math.abs(b.y - y) < 10)
  }

  function respawn(sc, a) {
    // 旧安全点如果压在地刺上或脚下已经没有地面，退回出生点，避免连续三次原地扎死
    const spot = a.safe && !hazardAtPosition(sc, a.safe.x, a.safe.y) && groundAtPosition(sc, a.safe.x, a.safe.y) ? a.safe : a.spawn
    a.safe = { x: spot.x, y: spot.y }
    a.state = 'normal'
    a.x = spot.x
    a.y = spot.y
    a.vx = 0
    a.vy = 0
    a.onGround = true
    a.ground = null
    a.flash = 1
    a.hangT = 0
    a.holdingAnchor = false
    a.crouchLatch = false
    a.jumpBuf = 0
    a.coyote = PHYS.coyote
    a.morph = false
    a.squash = 0
    sc.emit({ type: 'respawn', id: a.id })
  }
  scene.respawn = (a) => respawn(scene, a)

  // ---------- 输入 ----------
  scene.handleAction = (action, charId, down) => {
    if (action === ACTIONS.SWITCH) {
      if (down && scene.mode === 'solo' && scene.state === 'play') scene.switchActive()
      return
    }
    if (!charId) return
    // 单人模式：两套按键都落到当前操控角色身上，切人后继续用影一的键位
    if (scene.mode === 'solo') charId = scene.active
    if (!(charId in scene.input)) return
    const slot = scene.input[charId]
    if (action in slot) {
      slot[action] = down
      // 单人：松开时两个槽都清掉，避免切人后旧角色的按住状态卡死
      if (scene.mode === 'solo' && !down) {
        for (const id of Object.keys(scene.input)) scene.input[id][action] = false
      }
      return
    }
    const a = actor(charId)
    if (!a) return
    if (action === ACTIONS.JUMP && !down) {
      // 松手截断上升 = 可变跳高
      a.jumpHeld = false
      if (a.vy < -260) a.vy *= PHYS.jumpCut
      return
    }
    if (!down || !scene.isControlled(a) || scene.state !== 'play') return
    if (action === ACTIONS.JUMP) {
      a.jumpBuf = PHYS.jumpBuffer
      a.jumpHeld = true
      onJump(scene, a)
    } else if (action === ACTIONS.ACT) {
      onAct(scene, a)
    } else if (action === ACTIONS.PUSH) {
      tryPush(scene, a)
    }
  }
  scene.press = (action, charId) => scene.handleAction(action, charId, true)
  scene.release = (action, charId) => scene.handleAction(action, charId, false)
  scene.tap = (action, charId) => {
    scene.press(action, charId)
    scene.release(action, charId)
  }

  scene.switchActive = () => {
    const prev = scene.active
    const cur = actor(prev)
    const nextId = prev === 'A' ? 'B' : 'A'
    cur.crouchLatch = cur.crouch
    // 单人：离手角色的按住状态保留（推挤机关需要他继续出力），
    // 但离手角色不受操控，不会因此走动。
    scene.active = nextId
    scene.switches++
    scene.sfx('switchChar')
    scene.emit({ type: 'switch', active: scene.active, switches: scene.switches })
  }

  function doJump(sc, a) {
    const beat = sc.mech.kind === 'rhythm' && sc.mech.onBeat
    a.vy = -PHYS.jumpVel * (beat ? PHYS.beatBoost : 1)
    a.onGround = false
    a.ground = null
    a.coyote = 0
    a.jumpBuf = 0
    a.crouch = false
    a.crouchLatch = false
    a.airborne = 0
    sc.sfx('jump')
    if (beat) {
      sc.sfx('beat', 'accent')
      emitParticles(sc.particles, 'sparkle', a.x, a.y - 20, sc.style)
      sc.emit({ type: 'onBeatJump', id: a.id })
    }
  }

  // 跳跃键：只管跳、松绳、解粘；机关交互一律走互动键
  function onJump(sc, a) {
    if (a.state === 'swing') {
      swingRelease(sc, a, false)
      return
    }
    if (a.state === 'merged') {
      if (sc.mech.ball && sc.mech.ball.t >= 0.2) splitBall(sc, false)
      return
    }
    if (a.state !== 'normal' || a.stun > 0 || a.morph) return
    if (a.holdingAnchor) {
      a.holdingAnchor = false
      sc.sfx('release')
      sc.emit({ type: 'anchor', on: false })
      return
    }
    if (a.onGround || a.coyote > 0) doJump(sc, a)
  }
  scene.onJump = onJump

  // 互动键：抓锚 / 系绳 / 插销 / 化平台 / 抬箱 / 合体 / 投墨 / 拉一把
  function onAct(sc, a) {
    if (a.state !== 'normal' || a.stun > 0) return
    if (mechInteract(sc, a)) return
    if (sc.mech.kind === 'rope' && sc.mech.anchored) {
      if (tryGrabRope(sc, a)) return
    }
    if (mechGive(sc, a)) return
    if (sc.mech.kind === 'merge') {
      const other = sc.actors.find((o) => o !== a)
      if (a.onGround && other.state === 'normal' && other.onGround && Math.abs(other.x - a.x) <= sc.mech.p.radius + 40 && Math.abs(other.y - a.y) < 28) {
        tryMerge(sc, a)
        return
      }
    }
    if (tryPull(sc, a)) return
    a.bang = 0.35
  }
  scene.onAct = onAct

  // ---------- 每步更新 ----------
  function updateActor(sc, a, dt) {
    const timers = ['flash', 'inkFace', 'hatLost', 'bump', 'bang', 'quipT', 'mergeIntent', 'pushCd', 'pullCd', 'noFail', 'jitter', 'glitch', 'squash', 'landT']
    for (const k of timers) if (a[k] > 0) a[k] = Math.max(0, a[k] - dt)
    if (a.quipT <= 0) a.quip = null
    if (a.noFail <= 0 && a.state === 'normal' && a.willMiss) a.willMiss = false
    a.animT += dt

    if (a.state === 'dead') {
      a.deadT -= dt
      if (a.deadT <= 0) {
        if (sc.fails >= RULES.maxFails) sc.reset()
        else respawn(sc, a)
      }
      return
    }
    if (a.state === 'morph') return
    if (a.state === 'hang') {
      a.hangT -= dt
      if (a.hangT <= 0) {
        a.state = 'normal'
        a.vy = 60
      }
      return
    }
    if (a.state === 'teleport') {
      a.tpT -= dt
      if (a.tpT <= 0) {
        const out = a.tpOut || sc.mech.p.portalOut
        a.state = 'normal'
        a.x = out.x
        a.y = out.y
        a.tpOut = null
        a.vx = 0
        a.vy = 0
        a.onGround = true
        a.flash = 0.6
        sc.sfx('teleport')
        sc.emit({ type: 'teleported', id: a.id })
      }
      return
    }
    if (a.state === 'swing') return
    if (a.state === 'merged') {
      if (a === sc.actors[0]) {
        const b = sc.mech.ball
        if (b) {
          let dir = 0
          for (const o of sc.actors) {
            const h = sc.heldFor(o)
            dir += (h.right ? 1 : 0) - (h.left ? 1 : 0)
          }
          b.vx = Math.max(-1, Math.min(1, dir)) * 500
          applyGravity(b, dt)
          moveActor(sc, b, dt)
          b.onGround = false
        }
      }
      return
    }

    const prevY = a.y
    const wasGround = a.onGround
    a.blocked = false
    if (a.state === 'spring') {
      a.springT -= dt
      applyGravity(a, dt)
      moveActor(sc, a, dt)
      if (a.onGround || a.springT <= 0) a.state = 'normal'
      return
    }
    if (a.stun > 0) {
      a.stun -= dt
      a.crouch = false
      if (a.pushed && a.pushed.t > 0) {
        a.pushed.t -= dt
        a.vx = a.pushed.dir * (RULES.pushDist / 0.15)
      } else {
        a.pushed = null
        a.vx = 0
      }
      applyGravity(a, dt)
      moveActor(sc, a, dt)
      return
    }

    const held = sc.heldFor(a)
    const frozen = !sc.isControlled(a)
    if (a.onGround) a.coyote = PHYS.coyote
    else a.coyote = Math.max(0, a.coyote - dt)
    a.jumpBuf = Math.max(0, a.jumpBuf - dt)
    a.airborne = a.onGround ? 0 : a.airborne + dt

    // 蹲低只在地面生效；空中按 S/↓ 变成快速下落
    const wantCrouch = (held.crouch || a.crouchLatch) && !a.stackBase
    // 低梁下松开蹲下时不能起立，保持原位置，不发生水平修正/瞬移
    const stayLow = a.crouch && a.onGround && !canStand(sc, a)
    a.crouch = (wantCrouch || stayLow) && a.onGround
    a.h = a.crouch ? PHYS.crouchH : PHYS.actorH

    if (a.holdingAnchor) {
      a.vx = 0
      a.crouch = false
      a.h = PHYS.actorH
      if (!frozen && (held.left || held.right)) a.holdingAnchor = false
      applyGravity(a, dt)
      moveActor(sc, a, dt)
    } else {
      let dir = (held.right ? 1 : 0) - (held.left ? 1 : 0)
      if (!sc.isControlled(a)) dir = 0
      if (dir !== 0) a.facing = dir
      const speedScale = (a.crouch ? 0.36 : 1) * (a.gripSide ? 0.62 : 1) * (a.carrying ? 0.72 : 1)
      const target = dir * PHYS.moveSpeed * speedScale
      const accel = a.onGround ? PHYS.accelGround : PHYS.accelAir
      if (dir !== 0) a.vx = approach(a.vx, target, accel * dt)
      else a.vx = approach(a.vx, 0, (a.onGround ? PHYS.frictionGround : PHYS.frictionAir) * dt)

      // 空中下键快速下落
      if (held.crouch && !a.onGround) a.vy = Math.min(PHYS.maxFall, a.vy + PHYS.fastFall * dt)

      // 跳跃缓冲 + 土狼时间
      if (a.jumpBuf > 0 && a.coyote > 0 && !a.morph) {
        doJump(sc, a)
      }
      applyGravity(a, dt)
      moveActor(sc, a, dt)
      coopSupport(sc, a, prevY, dt)
    }

    if (a.onGround && !wasGround) {
      const impact = Math.max(0, a.vy)
      a.squash = impact > 900 ? 0.16 : 0.1
      a.landT = a.squash
      sc.sfx('land')
      emitParticles(sc.particles, 'ripple', a.x, a.y, sc.style)
      if (impact > 900) emitParticles(sc.particles, 'ink', a.x, a.y - 4, sc.style)
      if (a.jumpBuf > 0) doJump(sc, a)
    }
    if (a.onGround && !hazardAtPosition(sc, a.x, a.y)) {
      // 只记录真正安全的落脚点：压在地刺上时不更新安全点
      if (a.ground && !a.ground.id) a.safe = { x: a.x, y: a.y }
      if (a.ground && a.ground.type === 'dyn' && a.ground.safe !== false) a.safe = { x: a.x, y: a.y }
    }
    // 步态与拖尾
    if (a.onGround && Math.abs(a.vx) > 20) {
      a.walkPhase += dt * (13 + Math.abs(a.vx) * 0.012)
      a.stepT -= dt
      if (a.stepT <= 0) {
        a.stepT = 0.26
        sc.sfx('step', 'bg')
      }
      a.trailT -= dt
      if (a.trailT <= 0) {
        a.trailT = 0.075
        emitParticles(sc.particles, 'trail', a.x - a.facing * 16, a.y - 6, sc.style, { vx: a.vx, vy: a.vy })
      }
    } else if (a.onGround) {
      a.walkPhase = 0
    }
    if (a.pushing) {
      a.trailT -= dt
      if (a.trailT <= 0) {
        a.trailT = 0.1
        emitParticles(sc.particles, 'trail', a.x + a.facing * 14, a.y - 50, sc.style)
      }
    }
  }

  function checkHazards(sc) {
    for (const a of sc.actors) {
      if (a.state === 'dead' || a.state === 'merged' || a.state === 'morph') continue
      if (a.y > sc.killY && (a.state === 'normal' || a.state === 'spring')) {
        if (a.state === 'spring' || a.noFail > 0) {
          respawn(sc, a)
          sc.emit({ type: 'softFall', id: a.id })
        } else {
          sc.fail(a, 'fall')
        }
      }
      if (a.state !== 'normal') continue
      for (const s of sc.spikes) {
        if (overlapX(a, s) && a.y > s.y + 4 && a.y <= s.y + Math.max(26, s.h)) {
          sc.fail(a, 'spike')
          break
        }
      }
    }
    // 信息差关：踩到没报位的台子，先挂在边缘抖肩 0.8 秒再掉
    if (sc.mech.kind === 'ghost') {
      for (const a of sc.actors) {
        if (a.state !== 'normal' || a.onGround || a.vy <= 0) continue
        for (const f of sc.floatBlocks) {
          if (blockStandable(f, a, sc) || a.hangDone === f) continue
          if (overlapX(a, f) && a.y > f.y + 2 && a.y < f.y + 36) {
            a.state = 'hang'
            a.hangT = sc.mech.p.hangTime
            a.hangBlock = f
            a.hangDone = f
            a.x = f.x - 2
            a.y = f.y + 8
            a.vx = 0
            a.vy = 0
            sc.say(a, { text: '这台子是真的吗', meme: null })
            playMotif('狗熊哆嗦毛')
            sc.emit({ type: 'hang', id: a.id })
            break
          }
        }
      }
    }
  }

  // 横向相机：双人取两人中点，单人跟当前操控角色；像素关吸到 4px 网格保持硬边
  function updateCamera(sc, dt) {
    const max = Math.max(0, sc.worldW - VIEW_W)
    let focus
    if (sc.mode === 'solo') {
      const a = actor(sc.active)
      focus = a && a.state !== 'dead' ? a.x : (sc.actors[0].x + sc.actors[1].x) / 2
    } else {
      focus = (sc.actors[0].x + sc.actors[1].x) / 2
    }
    const target = Math.max(0, Math.min(max, focus - VIEW_W / 2))
    sc.camX += (target - sc.camX) * Math.min(1, dt * 7)
    if (Math.abs(target - sc.camX) < 0.5) sc.camX = target
    sc.camRenderX = sc.style === 'pixel' ? Math.round(sc.camX / 4) * 4 : sc.camX
  }

  function checkGoal(sc) {
    const g = sc.level.goal
    const z = g && g.zone
    if (!z) return
    if (g.requires && !sc.mech[g.requires]) return
    const inside = (a) =>
      a.state === 'normal' && a.onGround && a.x >= z.x && a.x <= z.x + z.w && a.y >= z.y && a.y <= z.y + z.h
    if (sc.actors.every(inside)) {
      sc.state = 'cheer'
      sc.cheerT = RULES.cheerTime
      sc.sfx('clap')
      sc.sfx('cheer')
      sc.flashBoth(0.6)
      emitParticles(sc.particles, 'sparkle', sc.actors[0].x, sc.actors[0].y - 60, sc.style)
      emitParticles(sc.particles, 'sparkle', sc.actors[1].x, sc.actors[1].y - 60, sc.style)
      sc.emit({ type: 'clear', time: sc.time, fails: sc.fails, switches: sc.switches })
    }
  }

  scene.update = (dt) => {
    const sc = scene
    if (sc.hitstop > 0) {
      sc.hitstop -= dt
      updateParticles(sc.particles, dt)
      return
    }
    const d = scSlowmo(sc, dt)
    if (sc.banner > 0) sc.banner -= dt
    if (sc.glitchT > 0) sc.glitchT -= dt
    if (sc.state === 'play') {
      sc.time += d
      updateMovers(sc, d)
      for (const a of sc.actors) updateActor(sc, a, d)
      updateMechanics(sc, d)
      updateRich(sc, d)
      checkHazards(sc)
      checkGoal(sc)
      updateCamera(sc, d)
    } else if (sc.state === 'cheer') {
      sc.cheerT -= dt
      for (const a of sc.actors) {
        a.walkPhase += dt * 10
        a.animT += dt
        if (a.flash > 0) a.flash -= dt
      }
      if (sc.cheerT <= 0) sc.state = 'done'
    }
    updateParticles(sc.particles, d)
  }

  function scSlowmo(sc, dt) {
    if (sc.slowmoT > 0) {
      sc.slowmoT -= dt
      return dt * 0.3
    }
    return dt
  }

  scene.render = (ctx, t, renderers) => {
    renderers.drawScene(ctx, scene, t)
    ctx.save()
    ctx.translate(-(scene.camRenderX || 0), 0)
    renderers.drawActors(ctx, scene, t)
    renderers.drawParticles(ctx, scene.particles, scene.style)
    ctx.restore()
    renderers.drawHUD(ctx, scene, t)
  }

  scene.enter = () => {
    scene.sfx(scene.style, 'accent')
    scene.emit({ type: 'enter', style: scene.style })
  }
  return scene
}

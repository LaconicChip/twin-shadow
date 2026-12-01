// 机关族：每关一个 kind。只改场景状态，不直接依赖渲染层。
// 每个机关实现三件事：init(scene) / update(scene, dt) / interact(scene, actor)。
import { stoodOn, overlapX, rideBlock } from './physics.js'
import { RULES, PHYS } from './constants.js'
import { playSound, playMotif } from './audio.js'

const top = (r) => ({ x: r.x, y: r.y + r.h, w: r.w })
const anyStood = (actors, rect, pad) => actors.some((a) => a.state === 'normal' && stoodOn(a, rect, pad))
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by)
const lerp = (a, b, k) => a + (b - a) * k

export function initMechanics(scene) {
  const p = scene.level.mechanismParams || {}
  const m = { kind: p.kind || 'none', p, t: 0 }
  scene.mech = m
  switch (m.kind) {
    case 'seesaw':
      m.up = false
      m.angle = -28
      break
    case 'syncDoor':
      m.plates = p.plates.map((pl) => ({ ...pl, on: false, was: false, pressAt: -99 }))
      m.open = false
      m.openT = 0
      break
    case 'rope':
      m.phase = 0
      m.omega = Math.sqrt(PHYS.gravity / p.rope.len)
      m.theta = -p.rope.ampDeg
      m.tied = false
      m.anchored = false
      break
    case 'merge':
      m.ball = null
      m.spikes = p.spikes
      break
    case 'ghost':
      m.confirmed = new Set()
      m.revealedFake = new Set()
      break
    case 'teleport':
      m.holdT = 0
      m.open = false
      m.latched = false
      m.pairs = (p.pairs && p.pairs.length ? p.pairs : [{ in: p.portalIn, out: p.portalOut }]).map((pair) => ({ ...pair }))
      break
    case 'push':
      m.L = 0
      m.R = 0
      m.imbT = 0
      m.fired = false
      m.openT = 0
      m.pushTick = 0
      break
    case 'drops':
      m.list = p.drops.map((d, i) => ({ id: i, ox: d.x, oy: d.y, x: d.x, y: d.y, state: 'rest', vx: 0, vy: 0, t: 0, by: null }))
      m.count = 0
      m.liftY = p.lift.yDown
      m.liftBlock = { x: p.lift.x, y: m.liftY, w: p.lift.w, h: p.lift.h, oneWay: true, id: 'lift', type: 'dyn' }
      m.raised = false
      m.done = false
      break
    // 双人抬箱：一人扛箱慢走，另一人必须站在配重板上保持平衡
    case 'carry':
      m.carrier = null
      m.box = { x: p.box.x, y: p.box.y, w: p.box.w, h: p.box.h, ox: p.box.x, oy: p.box.y, tilt: 0 }
      m.doorBlock = { x: p.door.x, y: p.door.y, w: p.door.w, h: p.door.h, id: 'door', type: 'dyn' }
      m.imbT = 0
      m.balanced = false
      m.done = false
      m.openT = 0
      break
    // 化平台：一人化作桥板让另一人踩过去，对岸按开关释放
    case 'morph':
      m.embodied = null
      m.plat = null
      m.done = false
      break
    // 节奏滚筒：滚筒上下浮动，踩点起跳跳得更高
    case 'rhythm':
      m.beat = 60 / (p.bpm || 100)
      m.beatT = 0
      m.phase = 0
      m.onBeat = false
      m.rollers = p.rollers.map((r, i) => ({ ...r, baseY: r.y, dy: 0, phase: r.phase || i * 0.9, oneWay: true, id: 'roller' + i, type: 'dyn' }))
      m.done = false
      break
    // 拉绳吊台：一人踩住拉绳把吊台升上去，到顶插销固定
    case 'lift':
      m.liftY = p.lift.yDown
      m.liftBlock = { x: p.lift.x, y: m.liftY, w: p.lift.w, h: p.lift.h, oneWay: true, id: 'lift', type: 'dyn' }
      m.latched = false
      m.holdT = 0
      m.rising = false
      m.done = false
      break
    default:
      break
  }
  // 弹簧 F3 是通用件，可带 0~n 个（单个对象或数组都兼容）
  m.springs = Array.isArray(p.spring) ? p.spring : p.spring ? [p.spring] : []
  refreshDynBlocks(scene)
  return m
}

// ---------------- 动态碰撞块 ----------------
export function refreshDynBlocks(scene) {
  const m = scene.mech
  const p = m.p
  const dyn = []
  switch (m.kind) {
    case 'seesaw':
      if (m.angle > -6) dyn.push({ x: p.bridge.x, y: p.bridge.y, w: p.bridge.w, h: p.bridge.h, oneWay: true, id: 'bridge', type: 'dyn' })
      break
    case 'syncDoor':
      if (m.openT < 0.5) dyn.push({ x: p.door.x, y: p.door.y - m.openT * 420, w: p.door.w, h: p.door.h, id: 'door', type: 'dyn' })
      break
    case 'push':
      if (m.openT < 0.45) dyn.push({ x: p.door.x, y: p.door.y - m.openT * 700, w: p.door.w, h: p.door.h + m.openT * 700, id: 'door', type: 'dyn' })
      break
    case 'drops':
      if (m.raised) dyn.push(m.liftBlock)
      break
    case 'carry':
      if (m.openT < 0.5) dyn.push({ ...m.doorBlock, y: m.doorBlock.y - m.openT * 620 })
      break
    case 'morph':
      if (m.plat) dyn.push(m.plat)
      break
    case 'rhythm':
      for (const r of m.rollers) dyn.push(r)
      break
    case 'lift':
      dyn.push(m.liftBlock)
      if (m.latched && p.step) dyn.push({ ...p.step, oneWay: true, id: 'liftStep', type: 'dyn' })
      break
    default:
      break
  }
  scene.dynBlocks = dyn.concat((scene.movers || []).map((m) => m.block))
}

function syncDoorBlock(scene) {
  // 开门动画期间门块每帧都在变，这里只刷新 syncDoor / push / drops 的动态块
  refreshDynBlocks(scene)
}

// ---------------- 交互键（跳跃/交互）----------------
// 返回 true 表示本次按键被机关吃掉，不再当作跳跃
export function mechInteract(scene, a) {
  const m = scene.mech
  const p = m.p
  switch (m.kind) {
    case 'rope': {
      if (a.holdingAnchor) {
        a.holdingAnchor = false
        scene.sfx('release')
        scene.emit({ type: 'anchor', on: false })
        return true
      }
      if (a.onGround && a.x >= p.anchor.x && a.x <= p.anchor.x + p.anchor.w) {
        a.holdingAnchor = true
        a.vx = 0
        scene.sfx('press')
        scene.emit({ type: 'anchor', on: true })
        return true
      }
      if (a.onGround && !m.tied && a.x >= p.tie.x && a.x <= p.tie.x + p.tie.w) {
        m.tied = true
        scene.sfx('press')
        scene.sfx('clap')
        scene.emit({ type: 'tied' })
        return true
      }
      break
    }
    case 'teleport': {
      const c = p.latch.x + p.latch.w / 2
      if (!m.latched && a.onGround && Math.abs(a.x - c) < 90 && Math.abs(a.y - p.latch.y - p.latch.h) < 20) {
        m.latched = true
        scene.sfx('press')
        scene.emit({ type: 'latched' })
        return true
      }
      break
    }
    case 'carry': {
      if (a.state !== 'normal' || !a.onGround) return false
      if (m.carrier === a.id) {
        dropBox(scene)
        scene.emit({ type: 'boxDrop', by: a.id })
        return true
      }
      if (m.carrier) return false
      const bc = m.box.x + m.box.w / 2
      if (Math.hypot(a.x - bc, a.y - 40 - m.box.y) < 170) {
        m.carrier = a.id
        m.imbT = 0
        scene.sfx('pickup')
        scene.emit({ type: 'boxPick', by: a.id })
        return true
      }
      return false
    }
    case 'morph': {
      if (a.morph) {
        const onMe = scene.actors.some((o) => o !== a && o.state === 'normal' && o.onGround && m.plat && stoodOn(o, m.plat, 10))
        if (onMe) {
          scene.say(a, { text: '身上有人，动不了', meme: null })
          return true
        }
        unmorph(scene, a)
        return true
      }
      if (!m.embodied && a.state === 'normal' && a.onGround && stoodOn(a, top(p.pad), 16)) {
        morph(scene, a)
        return true
      }
      // 对岸开关：释放化作桥板的队友
      if (m.embodied && a.onGround && stoodOn(a, top(p.switch), 16)) {
        const mate = scene.actors.find((o) => o.id === m.embodied)
        if (mate) {
          m.plat = null
          mate.morph = false
          mate.state = 'normal'
          mate.x = p.out[0]
          mate.y = p.out[1]
          mate.vx = 0
          mate.vy = 0
          mate.onGround = true
          mate.flash = 0.7
          m.embodied = null
          m.done = true
          scene.sfx('teleport')
          scene.flashBoth(0.4)
          scene.emit({ type: 'morphRelease' })
        }
        return true
      }
      break
    }
    case 'lift': {
      if (a.state !== 'normal' || !a.onGround) return false
      const lc = p.latch.x + p.latch.w / 2
      if (!m.latched && Math.abs(a.x - lc) < 80 && Math.abs(a.y - p.latch.y - p.latch.h) < 26) {
        m.latched = true
        m.done = true
        scene.sfx('press')
        scene.sfx('door')
        scene.emit({ type: 'latched' })
        refreshDynBlocks(scene)
        // 插销锁死后，绳子把下面拉绳的人一把拽上来
        const puller = scene.actors.find((o) => o.id !== a.id)
        if (puller && puller.state === 'normal') {
          puller.x = p.lift.x + p.lift.w / 2
          puller.y = p.lift.yUp
          puller.vx = 0
          puller.vy = 0
          puller.crouch = false
          puller.crouchLatch = false
          puller.onGround = true
          puller.ground = m.liftBlock
          puller.flash = 0.8
          scene.sfx('pull')
          scene.emit({ type: 'yank', id: puller.id })
        }
        return true
      }
      return false
    }
    default:
      break
  }
  return false
}

// ---------------- 每帧更新 ----------------
export function updateMechanics(scene, dt) {
  const m = scene.mech
  const p = m.p
  const actors = scene.actors
  m.t += dt
  switch (m.kind) {
    // 01 / 最终关段一：配重桥。左板（牛头配重）或右板（杠杆短臂）任一受压，桥面抬起。
    case 'seesaw': {
      const leftOn = anyStood(actors, top(p.plates.left), 14)
      const rightOn = anyStood(actors, top(p.plates.right), 14)
      const up = leftOn || rightOn
      if (up !== m.up) {
        m.up = up
        scene.sfx(up ? 'press' : 'release')
        scene.emit({ type: 'bridge', up })
      }
      m.angle = lerp(m.angle, up ? 0 : -28, Math.min(1, dt * 9))
      m.angle += (up ? -1 : 1) * 0.01
      if (m.angle <= -29) m.angle = -28
      if (m.angle >= 1) m.angle = 0
      const walkable = m.angle > -6
      if (walkable !== m.walkable) {
        m.walkable = walkable
        refreshDynBlocks(scene)
      }
      if (!walkable) {
        for (const a of actors) {
          if (a.ground && a.ground.id === 'bridge' && a.state === 'normal') {
            a.onGround = false
            a.ground = null
            a.vy = Math.max(a.vy, 60)
          }
        }
      }
      m.leftOn = leftOn
      m.rightOn = rightOn
      // 墨缸糊脸
      if (p.inkpot) for (const a of actors) {
        const inPot = overlapX(a, p.inkpot) && a.y > p.inkpot.y + 20
        if (inPot && !a.inPot) {
          a.inkFace = 2
          scene.sfx('splash')
          scene.emit({ type: 'inkpot', id: a.id })
        }
        a.inPot = inPot
      }
      break
    }
    // 03 / 最终关段二：同步门。两板同时受压才开；单板亮起后保持 4 秒。
    case 'syncDoor': {
      for (const pl of m.plates) {
        const on = anyStood(actors, top(pl), 10)
        if (m.reversed && !m.open) {
          pl.reversedActive = !on
        }
        if (on && !pl.was) {
          pl.pressAt = m.t
          const other = m.plates.find((q) => q !== pl)
          const otherPressed = other.on || m.t - other.pressAt <= p.window
          // 对面板子还亮着（4 秒保持期内）却没能在 0.8 秒窗口内同踩，才算错拍
          const otherArmed = other.pressAt > -90 && m.t - other.pressAt <= p.hold
          if (!m.open) {
            if (otherPressed) {
              m.open = true
              scene.sfx('door')
              scene.emit({ type: 'door', open: true })
              for (const a of actors) {
                if (Math.abs(a.x - 1540) < 90) a.hatLost = 1
              }
            } else if (otherArmed) {
              const who = actors.find((a) => stoodOn(a, top(pl), 10))
              if (who) {
                who.stun = 0.5
                who.stunPose = '墨点四溅'
                scene.sfx('offbeat')
                scene.emit({ type: 'offbeat', id: who.id })
              }
            }
          }
        }
        pl.on = on
        pl.was = on
        pl.armed = on || m.t - pl.pressAt <= p.hold
      }
      if (m.open && m.openT < 0.5) {
        m.openT = Math.min(0.5, m.openT + dt)
        syncDoorBlock(scene)
      }
      m.done = m.open
      break
    }
    // 05：摆绳。岸锚被抓住或对岸系绳后，绳子才吃得上力。
    case 'rope': {
      m.phase += m.omega * dt
      const amp = (p.rope.ampDeg * Math.PI) / 180
      m.theta = -amp * Math.cos(m.phase)
      m.thetaDot = amp * m.omega * Math.sin(m.phase)
      const anchored = actors.some((a) => a.holdingAnchor && a.state === 'normal') || m.tied
      if (anchored !== m.anchored) {
        m.anchored = anchored
        scene.emit({ type: 'anchor', on: anchored })
      }
      m.endX = p.rope.pivotX + p.rope.len * Math.sin(m.theta)
      m.endY = p.rope.pivotY + p.rope.len * Math.cos(m.theta)
      if (!anchored) {
        for (const a of actors) {
          if (a.state === 'swing') {
            swingRelease(scene, a, true)
            scene.emit({ type: 'ropeLimp', id: a.id })
          }
        }
      }
      for (const a of actors) {
        if (a.state === 'swing') {
          a.x = m.endX
          a.y = m.endY + 70
          a.vx = 0
          a.vy = 0
          a.onGround = false
        }
      }
      break
    }
    // 08：合体球。球滚过尖刺不受伤；2.5 秒到点自动散开。
    case 'merge': {
      if (!m.ball) {
        for (const a of actors) {
          a.mergeIntent = Math.max(0, (a.mergeIntent || 0) - dt)
          if (a.state === 'normal' && overlapX(a, m.spikes) && a.y >= m.spikes.y - 4 && a.y <= m.spikes.y + 40) {
            scene.fail(a, 'spike')
          }
        }
        // 双人：两人都在 0.8 秒内表达合体意愿才成（同步窗口）
        if (actors[0].mergeIntent > 0 && actors[1].mergeIntent > 0 && mergeAligned(scene)) doMerge(scene)
      } else {
        const b = m.ball
        b.t += dt
        b.roll += (b.vx * dt) / b.r
        if (b.t >= p.limit) splitBall(scene, true)
      }
      break
    }
    // 06：信息差。实心台要等影二走近“报位”后才踩得上；虚影桥只有影二能走。
    case 'ghost': {
      const reader = actors.find((a) => a.id === scene.reader)
      for (const f of scene.floatBlocks) {
        if (f.real && reader.state === 'normal' && dist(reader.x, reader.y - 48, f.x + f.w / 2, f.y) <= p.revealRadius) {
          if (!m.confirmed.has(f)) {
            m.confirmed.add(f)
            scene.sfx('reveal')
            scene.emit({ type: 'reveal', real: true, x: f.x + f.w / 2, y: f.y })
          }
        } else if (!f.real && reader.state === 'normal' && dist(reader.x, reader.y - 48, f.x + f.w / 2, f.y) <= p.revealRadius) {
          if (!m.revealedFake.has(f)) {
            m.revealedFake.add(f)
            scene.sfx('reveal')
            scene.emit({ type: 'reveal', real: false, x: f.x + f.w / 2, y: f.y })
          }
        }
      }
      break
    }
    // 09：传送接力。留守者踩住机关，门才亮；离开 1.5 秒后熄灭，高台开关可锁门。
    case 'teleport': {
      const held = anyStood(actors, top(p.holder), 10)
      m.holdT = held ? p.tolerance : Math.max(0, m.holdT - dt)
      const open = m.latched || m.holdT > 0
      if (open !== m.open) {
        m.open = open
        scene.sfx(open ? 'portal' : 'release')
        scene.emit({ type: 'portal', open })
      }
      if (m.open) {
        for (const a of actors) {
          if (a.state !== 'normal' || a.tpCooldown > 0) continue
          for (const pair of m.pairs) {
            const pin = pair.in
            if (!(overlapX(a, pin) && a.y > pin.y && a.y <= pin.y + pin.h + 4)) continue
            a.state = 'teleport'
            a.tpT = 0.35
            a.tpOut = pair.out
            a.vx = 0
            a.vy = 0
            a.tpCooldown = 1
            scene.sfx('portal')
            const other = actors.find((o) => o !== a)
            if (other && other.state === 'normal') {
              other.bump = 1.2
              scene.sfx('lamp')
              scene.emit({ type: 'lamp', id: other.id })
            }
            scene.emit({ type: 'teleport', id: a.id })
            break
          }
        }
      }
      m.done = m.latched
      break
    }
    // 11：推挤对抗。各推各的一侧；推的人离开推力板，这一侧的力就滑回去。
    // 两侧推力差 >35%（且轻的一侧已吃上力）持续 1 秒，墨木翻转。
    case 'push': {
      const onL = actors.filter((a) => a.state === 'normal' && stoodOn(a, top(p.plates.L), 10))
      const onR = actors.filter((a) => a.state === 'normal' && stoodOn(a, top(p.plates.R), 10))
      let pushL = false
      let pushR = false
      for (const a of actors) {
        a.pushing = false
        if (a.state !== 'normal') continue
        const h = scene.heldFor(a) || scene.input[a.id]
        if (onL.includes(a) && (h.right || scene.input[a.id].right)) pushL = true
        if (onR.includes(a) && (h.left || scene.input[a.id].left)) pushR = true
        if (onL.includes(a) && (h.right || scene.input[a.id].right)) {
          a.pushing = true
          a.facing = 1
        } else if (onR.includes(a) && (h.left || scene.input[a.id].left)) {
          a.pushing = true
          a.facing = -1
        }
      }
      if (!m.fired) {
        // 推的时候人被机关顶住，不会被自己推着走出去
        for (const a of onL) {
          if (!a.pushing) continue
          a.vx = 0
          a.x = Math.min(Math.max(a.x, p.plates.L.x + 24), p.plates.L.x + p.plates.L.w - 24)
        }
        for (const a of onR) {
          if (!a.pushing) continue
          a.vx = 0
          a.x = Math.min(Math.max(a.x, p.plates.R.x + 24), p.plates.R.x + p.plates.R.w - 24)
        }
      }
      if (!m.fired) {
        if (pushL) m.L = Math.min(p.target, m.L + p.rate * dt)
        else if (onL.length === 0) m.L = Math.max(0, m.L - p.decay * dt)
        if (pushR) m.R = Math.min(p.target, m.R + p.rate * dt)
        else if (onR.length === 0) m.R = Math.max(0, m.R - p.decay * dt)
        const hi = Math.max(m.L, m.R)
        const lo = Math.min(m.L, m.R)
        const imb = hi > 0 ? (hi - lo) / hi : 0
        m.imbalance = imb
        if (lo >= p.imbalanceFloor && imb > p.imbalance) m.imbT += dt
        else m.imbT = 0
        if (m.imbT >= p.imbalanceTime) {
          m.imbT = 0
          m.L = 0
          m.R = 0
          for (const a of actors) scene.fail(a, 'flip')
          scene.emit({ type: 'ramFlip' })
        }
        if (pushL || pushR) {
          m.pushTick -= dt
          if (m.pushTick <= 0) {
            m.pushTick = 0.45
            scene.sfx('push')
          }
        }
        if (m.L + m.R >= p.target && imb <= p.imbalance) {
          m.fired = true
          scene.sfx('shake')
          scene.sfx('door')
          playMotif('牛来')
          scene.emit({ type: 'ramFire' })
        }
      } else if (m.openT < 0.45) {
        m.openT = Math.min(0.45, m.openT + dt)
        syncDoorBlock(scene)
      }
      m.done = m.fired
      m.occL = onL.length > 0
      m.occR = onR.length > 0
      m.pushL = pushL
      m.pushR = pushR
      break
    }
    // 12：收集墨滴。投进对岸池子才算数；投失 3 秒后原位重生。没有倒计时。
    case 'drops': {
      for (const d of m.list) {
        if (d.state === 'flying') {
          d.vy += PHYS.gravity * dt
          d.x += d.vx * dt
          d.y += d.vy * dt
          let hit = false
          for (const key of Object.keys(p.pools)) {
            const pool = p.pools[key]
            if (d.x > pool.x && d.x < pool.x + pool.w && d.y > pool.y && d.y < pool.y + pool.h) {
              scoreDrop(scene, d, pool)
              hit = true
              break
            }
          }
          if (hit) continue
          if (d.y > scene.killY || d.x < -40 || d.x > 1960) {
            loseDrop(scene, d)
            continue
          }
          for (const b of scene.staticBlocks) {
            if (d.x > b.x && d.x < b.x + b.w && d.y > b.y && d.y < b.y + b.h) {
              d.state = 'rest'
              d.x = d.x
              d.y = b.y
              break
            }
          }
        } else if (d.state === 'lost') {
          d.t -= dt
          if (d.t <= 0) {
            d.state = 'rest'
            d.x = d.ox
            d.y = d.oy
            scene.emit({ type: 'dropRespawn', id: d.id })
          }
        } else if (d.state === 'rest') {
          for (const a of actors) {
            if (a.state !== 'normal' || a.carry.length >= 4) continue
            if (dist(a.x, a.y - 48, d.x, d.y - 8) < 52) {
              d.state = 'carried'
              d.by = a.id
              a.carry.push(d)
              scene.sfx('pickup')
            }
          }
        }
      }
      // 接应：队友从对岸抛过来、落在岸上的墨滴，可以由这一侧的角色拿去入池。
      // 自己这侧捡到的墨滴不算，必须抛进对岸池。
      for (const a of actors) {
        if (a.state !== 'normal' || a.carry.length === 0) continue
        for (const key of Object.keys(p.pools)) {
          const pool = p.pools[key]
          if (overlapX(a, { x: pool.x - 10, w: pool.w + 20 }) && a.y > pool.y - 4 && a.y < pool.y + pool.h + 4) {
            for (const d of a.carry.slice()) if (d.thrownBy && d.thrownBy !== a.id) scoreDrop(scene, d, pool)
          }
        }
      }
      if (m.raised && m.liftY > p.lift.yUp) {
        const prev = m.liftY
        m.liftY = Math.max(p.lift.yUp, m.liftY - 140 * dt)
        m.liftBlock.y = m.liftY
        rideBlock(scene, m.liftBlock, m.liftY - prev)
        syncDoorBlock(scene)
      }
      m.done = m.raised
      break
    }
    // 02：双人抬箱
    case 'carry': {
      const carrier = actors.find((a) => a.id === m.carrier)
      for (const a of actors) a.carrying = a === carrier
      if (carrier && !m.done) {
        if (carrier.state !== 'normal' || !carrier.onGround) {
          dropBox(scene)
        } else {
          m.box.x = carrier.x - m.box.w / 2 + carrier.facing * 20
          m.box.y = carrier.y - carrier.h - 4
          const partner = actors.find((a) => a !== carrier)
          m.balanced = partner.state === 'normal' && partner.onGround && stoodOn(partner, top(p.counter), 16)
          if (!m.balanced) {
            m.imbT += dt
            m.box.tilt = Math.min(20, m.box.tilt + dt * 28)
            if (m.imbT > p.tiltTime) {
              dropBox(scene)
              carrier.stun = 0.5
              carrier.stunPose = '背手定格'
              scene.say(carrier, { text: '太重了，扶一把', meme: null })
              scene.sfx('bonk')
            }
          } else {
            m.imbT = Math.max(0, m.imbT - dt * 2)
            m.box.tilt = Math.max(0, m.box.tilt - dt * 44)
          }
          if (!m.done && Math.abs(carrier.y - (p.plate.y + p.plate.h)) < 26 && carrier.x > p.plate.x - 20 && carrier.x < p.plate.x + p.plate.w + 20) {
            m.done = true
            m.carrier = null
            carrier.carrying = false
            m.box.x = p.plate.x + p.plate.w / 2
            m.box.y = p.plate.y
            m.box.tilt = 0
            scene.sfx('door')
            scene.flashBoth(0.3)
            scene.emit({ type: 'boxPlaced' })
          }
        }
      }
      if (m.done && m.openT < 0.5) {
        m.openT = Math.min(0.5, m.openT + dt)
        syncDoorBlock(scene)
      }
      break
    }
    // 07：化平台。化作桥板的人由机关托住，不再受重力。
    case 'morph': {
      const a = actors.find((o) => o.id === m.embodied)
      if (a && m.plat) {
        a.x = m.plat.x + m.plat.w / 2
        a.y = m.plat.y + m.plat.h + 6
        a.vx = 0
        a.vy = 0
      }
      break
    }
    // 10：节奏滚筒。滚筒上下浮动，踩拍起跳有加成。
    case 'rhythm': {
      m.phase += dt
      m.beatT -= dt
      if (m.beatT <= 0) {
        m.beatT = m.beat
        m.onBeat = true
        m.beatFlash = 0.18
        scene.emit({ type: 'beat' })
        scene.sfx('step', 'bg')
      }
      if (m.beatFlash > 0) {
        m.beatFlash -= dt
        if (m.beatFlash <= 0) m.onBeat = false
      }
      for (const r of m.rollers) {
        const prev = r.y
        r.y = r.baseY + Math.sin(m.phase * (r.speed || 1.5) + r.phase) * r.amp
        r.dy = r.y - prev
        rideBlock(scene, r, r.dy)
      }
      break
    }
    // 04：拉绳吊台。踩住拉绳（按住蹲或互动）吊台上升，到顶插销。
    case 'lift': {
      const puller = actors.find((a) => a.state === 'normal' && stoodOn(a, top(p.pad), 16))
      const held = puller ? scene.input[puller.id] : null
      const rider = actors.some((a) => a !== puller && a.state === 'normal' && a.ground === m.liftBlock)
      const pulling = !!(puller && (held.crouch || held.act || rider)) && !m.latched
      m.rising = pulling
      if (!m.latched) {
        const prev = m.liftY
        if (pulling) m.liftY = Math.max(p.lift.yUp, m.liftY - (p.riseSpeed || 200) * dt)
        else m.liftY = Math.min(p.lift.yDown, m.liftY + (p.fallSpeed || 70) * dt)
        const dy = m.liftY - prev
        if (dy !== 0) {
          m.liftBlock.y = m.liftY
          rideBlock(scene, m.liftBlock, dy)
        }
        if (pulling && m.liftY <= p.lift.yUp + 1 && !m.topNoted) {
          m.topNoted = true
          scene.emit({ type: 'liftTop' })
        }
      }
      m.done = m.latched
      break
    }
    default:
      break
  }
  // F3 代币弹簧：踩中弹飞 200px，弹到哪都不会死
  for (const s of m.springs) {
    for (const a of actors) {
      if (a.state !== 'normal' || (a.springCd || 0) > 0) continue
      if (stoodOn(a, top(s), 10) && overlapX(a, s)) {
        a.vy = -Math.sqrt(2 * PHYS.gravity * RULES.springHeight)
        a.vx = a.facing * 240
        a.onGround = false
        a.state = 'spring'
        a.springT = 0.6
        a.springCd = 1
        scene.sfx('spring')
        scene.emit({ type: 'spring', id: a.id })
      }
    }
  }
  for (const a of actors) {
    a.springCd = Math.max(0, (a.springCd || 0) - dt)
    a.tpCooldown = Math.max(0, (a.tpCooldown || 0) - dt)
  }
}

function scoreDrop(scene, d, pool) {
  const m = scene.mech
  d.state = 'scored'
  const holder = scene.actors.find((a) => a.id === d.by)
  if (holder) holder.carry = holder.carry.filter((x) => x !== d)
  m.count++
  scene.sfx('drop')
  scene.emit({ type: 'dropScore', count: m.count, x: pool.x + pool.w / 2, y: pool.y })
  if (m.count >= scene.mech.p.target && !m.raised) {
    m.raised = true
    scene.sfx('goal')
    scene.emit({ type: 'liftRaised' })
  }
}

function loseDrop(scene, d) {
  const m = scene.mech
  d.state = 'lost'
  d.t = m.p.respawn
  const thrower = scene.actors.find((a) => a.id === d.by)
  if (thrower) {
    thrower.inkFace = Math.max(thrower.inkFace || 0, 0.6)
    scene.say(thrower, scene.lines.fail)
    playMotif('爱你老己')
  }
  scene.emit({ type: 'dropLost', id: d.id, by: d.by })
}

// 抛出墨滴（交付键）
export function mechGive(scene, a) {
  const m = scene.mech
  if (m.kind !== 'drops' || a.carry.length === 0) return false
  for (const d of a.carry) {
    d.state = 'flying'
    d.by = a.id
    d.thrownBy = a.id
    d.x = a.x + a.facing * 20
    d.y = a.y - 84
    d.vx = a.facing * m.p.throwVx
    d.vy = m.p.throwVy
  }
  a.carry = []
  scene.sfx('throw')
  scene.emit({ type: 'throw', id: a.id })
  return true
}

export function mergeAligned(scene) {
  const [x, y] = scene.actors
  return (
    Math.abs(x.x - y.x) <= scene.mech.p.radius + 32 &&
    x.onGround && y.onGround && x.state === 'normal' && y.state === 'normal' &&
    Math.abs(x.y - y.y) < 24
  )
}

// 交互键尝试合体：单人按一次即可；双人各自按一次且落在 0.8 秒窗口内。
export function tryMerge(scene, a) {
  if (!mergeAligned(scene)) {
    scene.say(a, { text: '离队友再近一点', meme: null })
    return false
  }
  if (scene.mode === 'solo') {
    doMerge(scene)
    return true
  }
  a.mergeIntent = RULES.syncWindow
  const other = scene.actors.find((o) => o !== a)
  if (other.mergeIntent > 0) doMerge(scene)
  return true
}

export function doMerge(scene) {
  const m = scene.mech
  const [x, y] = scene.actors
  m.ball = { x: (x.x + y.x) / 2, y: Math.max(x.y, y.y), w: m.p.radius * 2, h: m.p.radius * 2, r: m.p.radius, vx: 0, vy: 0, onGround: true, ground: null, t: 0, roll: 0, id: 'ball' }
  x.state = y.state = 'merged'
  x.mergeIntent = y.mergeIntent = 0
  scene.sfx('merge')
  playMotif('科目三')
  scene.emit({ type: 'merge' })
}

export function splitBall(scene, auto) {
  const m = scene.mech
  const b = m.ball
  if (!b) return
  const [x, y] = scene.actors
  m.ball = null
  const over = overlapX(b, m.spikes) && b.y >= m.spikes.y - 4
  x.state = y.state = 'normal'
  x.x = b.x - 30
  y.x = b.x + 30
  x.y = y.y = b.y
  x.vx = y.vx = 0
  x.vy = y.vy = 0
  scene.sfx('split')
  scene.emit({ type: 'split', auto })
  if (over) {
    scene.fail(x, 'mergeBreak')
    scene.fail(y, 'mergeBreak')
  }
}

export function swingRelease(scene, a, limp) {
  const m = scene.mech
  const p = m.p
  const theta = m.theta
  const vx = p.rope.len * Math.cos(theta) * m.thetaDot
  const vy = -p.rope.len * Math.sin(theta) * m.thetaDot
  a.state = 'normal'
  a.vx = Math.max(-760, Math.min(760, vx))
  a.vy = limp ? 60 : vy
  a.onGround = false
  a.ground = null
  if (!limp) {
    // 预判落点：不在岸上就先来两下侧闪再掉
    const land = predictLandX(a, 860, PHYS.gravity)
    a.willMiss = !(land <= 730 || land >= 1250)
    if (a.willMiss) {
      a.jitter = 0.45
      scene.emit({ type: 'sidestep', id: a.id })
    }
    scene.emit({ type: 'swingRelease', id: a.id, land, deg: (theta * 180) / Math.PI })
  }
}

export function predictLandX(a, groundY, g) {
  const dy = groundY - a.y
  const disc = a.vy * a.vy + 2 * g * dy
  if (disc < 0) return NaN
  const t = (-a.vy + Math.sqrt(disc)) / g
  return a.x + a.vx * t
}

// 抓绳：站在岸边，绳端荡到手边时按交互键
export function tryGrabRope(scene, a) {
  const m = scene.mech
  const p = m.p
  if (!m.anchored) {
    scene.say(a, { text: '绳子是软的，得有人抓住锚点', meme: null })
    return false
  }
  const hands = { x: a.x, y: a.y - 70 }
  if (dist(hands.x, hands.y, m.endX, m.endY) > p.grabRange) {
    scene.say(a, { text: '等绳荡过来', meme: null })
    return false
  }
  a.state = 'swing'
  a.onGround = false
  a.ground = null
  a.facing = 1
  scene.sfx('stack')
  playMotif('科目三')
  scene.emit({ type: 'grab', id: a.id })
  return true
}

export function hasPlates(scene) {
  return scene.mech.kind === 'syncDoor'
}

// ---------- 抬箱 ----------
export function dropBox(scene) {
  const m = scene.mech
  const carrier = scene.actors.find((a) => a.id === m.carrier)
  if (carrier) carrier.carrying = false
  m.carrier = null
  m.imbT = 0
  m.box.tilt = 0
  m.box.x = m.box.ox
  m.box.y = m.box.oy
  scene.sfx('release')
  scene.emit({ type: 'boxDrop' })
}

// ---------- 化平台 ----------
function morph(scene, a) {
  const m = scene.mech
  const p = m.p
  const span = p.span || 220
  const plankH = p.plankH || 26
  a.morphHome = { x: a.x, y: a.y }
  a.morph = true
  a.state = 'morph'
  a.vx = 0
  a.vy = 0
  a.crouch = false
  m.embodied = a.id
  m.plat = {
    x: a.facing > 0 ? a.x - 6 : a.x - span + 6,
    y: a.y - plankH - 2,
    w: span,
    h: plankH,
    oneWay: true,
    id: 'morphPlat',
    type: 'dyn',
  }
  scene.sfx('stack')
  scene.emit({ type: 'morph', id: a.id })
  refreshDynBlocks(scene)
}

function unmorph(scene, a) {
  const m = scene.mech
  a.morph = false
  a.state = 'normal'
  if (a.morphHome) {
    a.x = a.morphHome.x
    a.y = a.morphHome.y
  }
  a.vx = 0
  a.vy = 0
  a.onGround = true
  m.embodied = null
  m.plat = null
  scene.sfx('release')
  scene.emit({ type: 'unmorph', id: a.id })
  refreshDynBlocks(scene)
}

export function plateRects(scene) {
  const m = scene.mech
  if (m.kind === 'seesaw') return [top(m.p.plates.left), top(m.p.plates.right)]
  if (m.kind === 'syncDoor') return m.plates.map((pl) => top(pl))
  if (m.kind === 'push') return [top(m.p.plates.L), top(m.p.plates.R)]
  if (m.kind === 'teleport') return [top(m.p.holder)]
  return []
}

// 机关、贴纸、终点标记的绘制。只依赖 styles.js 的画笔原语，三种画风共用同一份代码。
import { PAL, sceneShake } from './styles.js'

const top = (r) => r.y + r.h
const pulse = (t, speed = 3) => 0.5 + 0.5 * Math.sin(t * speed)

export function plate(S, r, pressed, opt = {}) {
  const P = PAL[S.style]
  const dy = pressed ? 6 : 0
  const cx = r.x + r.w / 2
  const cy = r.y + dy + r.h / 2
  if (S.style === 'ink') {
    S.rect(r.x, r.y + dy, r.w, r.h - dy, { fill: P.ink, stroke: P.deep, lw: 2, r: 3, alpha: 0.86 })
    S.rect(r.x + 8, r.y + dy + 4, r.w - 16, 4, { fill: P.mist, stroke: null, alpha: 0.32 })
    S.circle(cx, cy, 13, { fill: null, stroke: P.seal, lw: 2, alpha: pressed ? 0.95 : 0.35 })
    S.circle(cx, cy, 4, { fill: P.seal, alpha: pressed ? 1 : 0.45, stroke: null })
    for (const dx of [-r.w / 2 + 16, r.w / 2 - 16]) {
      S.circle(cx + dx, cy, 2, { fill: P.bg, alpha: 0.4, stroke: null })
    }
  } else if (S.style === 'cartoon') {
    S.rect(r.x, r.y + dy + 6, r.w, r.h - dy, { fill: P.brown, stroke: P.line, lw: 3, r: 10 })
    S.rect(r.x + 4, r.y + dy, r.w - 8, 12, { fill: P.sun, stroke: P.line, lw: 3, r: 7 })
    S.circle(cx, cy, 15, { fill: pressed ? P.seal : P.bg, stroke: P.line, lw: 3 })
    S.circle(cx, cy, 6, { fill: pressed ? P.sun : P.sky, stroke: P.line, lw: 2 })
    for (const dx of [-r.w / 2 + 18, r.w / 2 - 18]) S.circle(cx + dx, cy, 3, { fill: P.line, stroke: null })
  } else {
    S.rect(r.x, r.y + dy, r.w, r.h - dy, { fill: '#7A8B9C', stroke: null })
    S.rect(r.x + 8, r.y + dy, r.w - 16, 8, { fill: '#9AA8B8', stroke: null })
    S.rect(cx - 12, cy - 10, 24, 20, { fill: pressed ? PAL.pixel.gold : PAL.pixel.steel, stroke: null })
    S.rect(cx - 4, cy - 4, 8, 8, { fill: pressed ? PAL.pixel.cream : PAL.pixel.steel, stroke: null })
  }
  if (opt.lamp) {
    const ly = r.y - 66
    S.line(cx, r.y, cx, ly + 18, { stroke: S.style === 'ink' ? P.grey : P.line, lw: 4 })
    S.ellipse(cx, ly, 22, 24, { fill: opt.lamp === 'on' ? P.seal : opt.lamp === 'armed' ? P.seal : P.grey, stroke: S.style === 'ink' ? P.deep : P.line, lw: 2, alpha: 0.95 })
    S.rect(cx - 14, ly - 28, 28, 5, { fill: S.style === 'ink' ? P.ink : P.brown, stroke: null })
    S.rect(cx - 14, ly + 22, 28, 5, { fill: S.style === 'ink' ? P.ink : P.brown, stroke: null })
    if (opt.lamp === 'on') {
      S.circle(cx, ly, 46, { fill: P.seal, alpha: 0.12, stroke: null })
      S.circle(cx, ly, 8, { fill: P.sun || P.bg, alpha: 0.8, stroke: null })
    }
  }
}

export function spring(S, s, t) {
  const P = PAL[S.style]
  const cx = s.x + s.w / 2
  const base = top(s)
  for (let i = 0; i < 3; i++) {
    const y1 = base - 6 - i * 7
    S.line(s.x + 4, y1, s.x + s.w - 4, y1 - 5, { stroke: S.style === 'ink' ? P.grey : P.line, lw: 3 })
  }
  S.rect(s.x - 6, s.y - 6, s.w + 12, 10, { fill: P.seal || P.danger, stroke: S.style === 'ink' ? P.deep : P.cream, r: 3 })
}

function oxHead(S, x, y, pressed) {
  const P = PAL[S.style]
  const dy = pressed ? 5 : 0
  S.circle(x, y + dy, 24, { fill: S.style === 'ink' ? P.ink : P.brown, stroke: S.style === 'ink' ? P.deep : P.line, alpha: S.style === 'ink' ? 0.75 : 1 })
  S.line(x - 18, y - 10 + dy, x - 30, y - 34 + dy, { stroke: S.style === 'ink' ? P.grey : P.line, lw: 5 })
  S.line(x + 18, y - 10 + dy, x + 30, y - 34 + dy, { stroke: S.style === 'ink' ? P.grey : P.line, lw: 5 })
  S.circle(x - 9, y - 2 + dy, 3, { fill: P.bg, stroke: null })
  S.circle(x + 9, y - 2 + dy, 3, { fill: P.bg, stroke: null })
  S.circle(x, y + 9 + dy, 7, { fill: P.seal || P.pink, stroke: null })
}

function seesaw(S, scene, t) {
  const P = PAL[S.style]
  const m = scene.mech
  const p = m.p
  S.line(p.seesawPivotX, 1000, p.seesawPivotX, 812, { stroke: S.style === 'ink' ? P.grey : P.line, lw: 6 })
  // 桥板：绕右岸铰链转动，负角度时自由端垂进水里
  const a = (m.angle * Math.PI) / 180
  const hx = p.bridge.hingeX
  const hy = p.bridge.y + 9
  const ex = hx - Math.cos(a) * p.bridge.w
  const ey = hy - Math.sin(a) * p.bridge.w
  S.line(hx, hy, ex, ey, { stroke: S.style === 'ink' ? P.ink : P.brown, lw: 20, alpha: S.style === 'ink' ? 0.88 : 1, fly: true })
  S.line(hx, hy - 6, ex, ey - 6, { stroke: S.style === 'ink' ? P.grey : P.bg, lw: 3, alpha: 0.5 })
  for (let i = 1; i < 5; i++) {
    const t = i / 5
    const x = hx + (ex - hx) * t
    const y = hy + (ey - hy) * t
    S.line(x - 3, y - 7, x + 3, y + 7, { stroke: S.style === 'ink' ? P.bg : P.line, lw: 1.5, alpha: 0.35 })
  }
  S.circle(hx, hy, 10, { fill: P.seal || P.sun, stroke: S.style === 'ink' ? P.deep : P.line })
  plate(S, p.plates.left, m.leftOn, {})
  oxHead(S, p.plates.left.x + 70, p.plates.left.y - 24, m.leftOn)
  plate(S, p.plates.right, m.rightOn, {})
  if (p.inkpot) {
    const k = p.inkpot
    const dark = S.style === 'ink' ? P.ink : P.brown
    const edge = S.style === 'ink' ? P.deep : P.line
    S.rect(k.x - 14, k.y + 6, k.w + 28, k.h + 8, { fill: dark, stroke: edge, lw: 2, alpha: S.style === 'ink' ? 0.88 : 1, r: 14 })
    S.rect(k.x - 8, k.y + 26, k.w + 16, 8, { fill: P.seal || P.gold, stroke: null, alpha: 0.75 })
    S.ellipse(k.x + k.w / 2, k.y + 8, k.w / 2 + 14, 12, { fill: dark, stroke: edge, lw: 2 })
    S.ellipse(k.x + k.w / 2, k.y + 8, k.w / 2 + 14, 12, { fill: null, stroke: P.bg, lw: 2, alpha: 0.45 })
    S.ellipse(k.x + k.w / 2, k.y + 10, k.w / 2 - 2, 8, { fill: P.deep || P.bg, stroke: null, alpha: 0.95 })
    S.ellipse(k.x + k.w / 2 - 16, k.y + 9, 9, 3, { fill: P.mist || P.cream, stroke: null })
    S.circle(k.x + k.w + 2, k.y + 46, 11, { fill: P.seal || P.danger, stroke: edge, lw: 2 })
    S.text('墨', k.x + k.w + 2, k.y + 52, 14, { fill: P.bg, weight: 'bold', align: 'center', stamp: true })
  }
}

function syncDoor(S, scene, t) {
  const P = PAL[S.style]
  const m = scene.mech
  const p = m.p
  for (const pl of m.plates) {
    plate(S, pl, pl.on, { lamp: pl.on ? 'on' : pl.armed ? 'armed' : 'off' })
    if (pl.armed && !m.open) {
      const left = Math.max(0, 1 - (m.t - pl.pressAt) / p.window)
      S.dash(true)
      S.circle(pl.x + pl.w / 2, pl.y - 54, 22 + left * 34, { fill: null, stroke: P.seal || P.danger, lw: 2 })
      S.dash(false)
    }
  }
  const d = p.door
  gate(S, d, m.openT, 840)
  if (m.open) {
    // 门楣上的击掌图标
    S.line(1522, 300, 1538, 288, { stroke: P.seal || P.danger, lw: 5 })
    S.line(1558, 300, 1542, 288, { stroke: P.seal || P.danger, lw: 5 })
    S.circle(1540, 286, 6 + pulse(t, 8) * 3, { fill: P.seal || P.sun, stroke: null })
  }
  if (m.reversed) S.text('反', 1560, 240, 48, { fill: P.seal || P.danger, weight: 'bold', align: 'center' })
}

function gate(S, d, openT, travel) {
  const P = PAL[S.style]
  const post = S.style === 'ink' ? P.ink : P.brown
  const line = S.style === 'ink' ? P.deep : P.line
  // 门柱
  S.rect(d.x - 26, d.y - 46, 18, d.h + 46, { fill: post, stroke: line, lw: 2, r: 3 })
  S.rect(d.x + d.w + 8, d.y - 46, 18, d.h + 46, { fill: post, stroke: line, lw: 2, r: 3 })
  // 门楣
  S.rect(d.x - 40, d.y - 66, d.w + 80, 22, { fill: post, stroke: line, lw: 2, r: 4 })
  S.rect(d.x - 30, d.y - 76, d.w + 60, 10, { fill: P.seal || P.sun, stroke: null, r: 3, alpha: 0.85 })
  // 门板
  const y = d.y - openT * travel
  S.rect(d.x, y, d.w, d.h, { fill: S.style === 'ink' ? P.grey : P.steel || P.sky, stroke: line, lw: 2, r: 2 })
  for (let i = 1; i < 5; i++) {
    S.line(d.x + 2, y + i * (d.h / 5), d.x + d.w - 2, y + i * (d.h / 5), { stroke: P.bg, lw: 1, alpha: 0.5 })
  }
  S.circle(d.x + d.w / 2, y + d.h * 0.52, 5, { fill: P.seal || P.danger, stroke: null })
}

function rope(S, scene, t) {
  const P = PAL[S.style]
  const m = scene.mech
  const p = m.p
  const r = p.rope
  S.line(r.pivotX, 0, r.pivotX, r.pivotY, { stroke: S.style === 'ink' ? P.grey : P.line, lw: 8 })
  // 摆荡弧线提示
  const amp = (r.ampDeg * Math.PI) / 180
  let prev = null
  for (let i = 0; i <= 24; i++) {
    const th = -amp + (2 * amp * i) / 24
    const x = r.pivotX + r.len * Math.sin(th)
    const y = r.pivotY + r.len * Math.cos(th)
    if (prev && i % 2 === 0) S.line(prev[0], prev[1], x, y, { stroke: S.style === 'ink' ? P.mist : P.sky, lw: 2, alpha: 0.8 })
    prev = [x, y]
  }
  const ropeColor = m.anchored ? (S.style === 'ink' ? P.deep : P.line) : (S.style === 'ink' ? P.grey : P.steel || P.sky)
  if (!m.anchored) S.dash(true)
  S.line(r.pivotX, r.pivotY, m.endX, m.endY, { stroke: ropeColor, lw: 3 })
  S.dash(false)
  // 绳身上的布条
  for (const f of [0.3, 0.52, 0.76]) {
    const x = r.pivotX + (m.endX - r.pivotX) * f
    const y = r.pivotY + (m.endY - r.pivotY) * f
    S.rect(x - 9, y - 4, 18, 28, { fill: P.seal || P.danger, stroke: S.style === 'ink' ? P.deep : P.line, r: 2 })
  }
  S.circle(r.pivotX, r.pivotY, 12, { fill: P.seal || P.sun, stroke: S.style === 'ink' ? P.deep : P.line })
  // 岸锚
  const an = p.anchor
  S.line(an.postX, 860, an.postX, 772, { stroke: S.style === 'ink' ? P.ink : P.brown, lw: 10 })
  S.circle(an.postX, 766, 14, { fill: scene.actors.some((a) => a.holdingAnchor) ? P.seal || P.danger : P.bg, stroke: S.style === 'ink' ? P.deep : P.line })
  S.text('锚', an.postX, 740, 24, { fill: P.seal || P.line, align: 'center' })
  // 对岸系绳点
  const tie = p.tie
  const tx = tie.x + tie.w / 2
  S.line(tx, 860, tx, 780, { stroke: S.style === 'ink' ? P.ink : P.brown, lw: 8 })
  S.circle(tx, 774, 12, { fill: m.tied ? P.seal || P.danger : P.bg, stroke: S.style === 'ink' ? P.deep : P.line })
  S.text('系', tx, 748, 24, { fill: P.seal || P.line, align: 'center' })
}

function merge(S, scene, t) {
  const P = PAL[S.style]
  const p = scene.mech.p
  for (const c of [p.startCircle, p.endCircle]) {
    S.circle(c.x, c.y - 6, 44 + pulse(t, 2) * 4, { fill: null, stroke: P.seal || P.gold, lw: 4 })
  }
}

function ghost(S, scene, t) {
  const P = PAL[S.style]
  const reader = scene.actors.find((a) => a.id === scene.reader)
  if (reader.state === 'normal') {
    S.dash(true)
    S.circle(reader.x, reader.y - 48, scene.mech.p.revealRadius, { fill: null, stroke: P.seal || P.danger, lw: 2, alpha: 0.5 })
    S.dash(false)
  }
}

function teleport(S, scene, t) {
  const P = PAL[S.style]
  const m = scene.mech
  const p = m.p
  const col = m.open ? P.seal || P.gold : P.grey || P.steel
  plate(S, p.holder, scene.mech.holdT > 0 && !m.latched, { lamp: m.open ? 'on' : 'off' })

  const pairs = m.pairs && m.pairs.length ? m.pairs : [{ in: p.portalIn, out: p.portalOut }]
  S.dash(true)
  S.line(p.holder.x + p.holder.w / 2, p.holder.y - 4, pairs[0].in.x, pairs[0].in.y + 20, { stroke: col, lw: 2, alpha: 0.7 })
  S.dash(false)
  pairs.forEach((pair, k) => {
    const pin = pair.in
    const cx = pin.x + pin.w / 2
    const cy = pin.y + pin.h / 2 - 12
    // 门框
    S.rect(pin.x - 18, pin.y + 4, 16, pin.h + 24, { fill: S.style === 'ink' ? P.ink : P.brown, stroke: S.style === 'ink' ? P.deep : P.line, lw: 2, r: 3 })
    S.rect(pin.x + pin.w + 2, pin.y + 4, 16, pin.h + 24, { fill: S.style === 'ink' ? P.ink : P.brown, stroke: S.style === 'ink' ? P.deep : P.line, lw: 2, r: 3 })
    S.line(pin.x - 26, pin.y + 2, pin.x + pin.w + 26, pin.y + 2, { stroke: S.style === 'ink' ? P.ink : P.brown, lw: 10 })
    // 门内旋涡
    S.ellipse(cx, cy, 34, 48, { fill: col, alpha: m.open ? 0.16 : 0.08, stroke: col, lw: 3 })
    if (m.open) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + t * 1.6 + k
        S.circle(cx + Math.cos(a) * 26, cy + Math.sin(a) * 38, 4, { fill: col, stroke: null, alpha: 0.75 })
      }
      S.ellipse(cx, cy, 14 + pulse(t, 5) * 6, 22 + pulse(t, 5) * 8, { fill: col, alpha: 0.3, stroke: null })
    }
    // 出口门
    const out = pair.out
    const oc = out.y - 52
    S.ellipse(out.x, oc, 36, 50, { fill: col, alpha: m.open ? 0.14 : 0.06, stroke: col, lw: 3 })
    if (m.open) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - t * 1.4 - k * 0.6
        S.circle(out.x + Math.cos(a) * 27, oc + Math.sin(a) * 40, 3.5, { fill: col, stroke: null, alpha: 0.7 })
      }
    }
  })
  // 插销：木座 + 拉杆 + 铜球
  const l = p.latch
  const lx = l.x + l.w / 2
  S.rect(l.x, top(l) - 14, l.w, 14, { fill: S.style === 'ink' ? P.ink : P.brown, stroke: S.style === 'ink' ? P.deep : P.line, lw: 2, r: 4 })
  S.rect(l.x + 8, top(l) - 20, l.w - 16, 6, { fill: P.grey || P.steel, stroke: null, alpha: 0.5 })
  S.line(lx, top(l) - 14, lx + (m.latched ? 24 : -24), top(l) - 50, { stroke: S.style === 'ink' ? P.deep : P.line, lw: 6 })
  S.circle(lx + (m.latched ? 24 : -24), top(l) - 52, 10, { fill: m.latched ? P.seal : P.gold, stroke: S.style === 'ink' ? P.deep : P.line })
  if (m.latched) S.circle(lx + 24, top(l) - 52, 24, { fill: P.seal, alpha: 0.14, stroke: null })
}

function push(S, scene, t) {
  const P = PAL[S.style]
  const m = scene.mech
  const p = m.p
  const bars = [
    [p.plates.L, m.L],
    [p.plates.R, m.R],
  ]
  for (const [r, v] of bars) {
    plate(S, r, false)
    // 铜框压力表：木框 + 红汞柱 + 中线
    const bx = r.x - 14
    const by = r.y - 104
    const bw = r.w + 28
    S.rect(bx - 4, by - 4, bw + 8, 28, { fill: S.style === 'ink' ? P.ink : P.brown, stroke: S.style === 'ink' ? P.deep : P.line, lw: 2, r: 6 })
    S.rect(bx, by, bw, 20, { fill: S.style === 'ink' ? P.bg : P.cream, stroke: S.style === 'ink' ? P.deep : P.line, lw: 2, r: 4 })
    if (v > 0) S.rect(bx + 3, by + 3, ((bw - 6) * v) / p.target, 14, { fill: P.seal || P.danger, stroke: null, r: 3 })
    S.line(bx + bw * 0.5, by - 6, bx + bw * 0.5, by + 26, { stroke: S.style === 'ink' ? P.deep : P.line, lw: 2 })
    for (let i = 1; i < 4; i++) S.line(bx + (bw * i) / 4, by + 4, bx + (bw * i) / 4, by + 16, { stroke: P.grey, lw: 1, alpha: 0.45 })
  }
  // 墨木与导轨
  const prog = m.fired ? 1 : Math.min(1, (m.L + m.R) / p.target)
  const rx = p.ram.x + p.ram.travel * prog
  S.line(p.ram.x - 20, p.ram.y + 74, p.door.x, p.ram.y + 74, { stroke: S.style === 'ink' ? P.mist : P.sky, lw: 4 })
  S.rect(rx, p.ram.y, p.ram.w, p.ram.h, { fill: S.style === 'ink' ? P.ink : P.brown, stroke: S.style === 'ink' ? P.deep : P.line, lw: 2, r: 20 })
  for (let i = 0; i < 5; i++) S.line(rx + 30 + i * 28, p.ram.y + 12, rx + 60 + i * 28, p.ram.y + 30, { stroke: S.style === 'ink' ? P.grey : P.line, lw: 2, alpha: 0.55 })
  // 撞头：牛首
  const hx = rx + p.ram.w + 6
  const hy = p.ram.y + p.ram.h / 2
  S.circle(hx, hy, 30, { fill: S.style === 'ink' ? P.ink : P.brown, stroke: S.style === 'ink' ? P.deep : P.line, lw: 2 })
  S.line(hx - 18, hy - 30, hx - 34, hy - 48, { stroke: S.style === 'ink' ? P.grey : P.cream, lw: 6 })
  S.line(hx + 18, hy - 30, hx + 34, hy - 48, { stroke: S.style === 'ink' ? P.grey : P.cream, lw: 6 })
  S.circle(hx - 9, hy - 2, 4, { fill: P.bg, stroke: null })
  S.circle(hx + 9, hy - 2, 4, { fill: P.bg, stroke: null })
  const d = p.door
  if (m.openT < 0.45) gate(S, d, m.openT, 700)
}

// ---------- 新机关 ----------
// 像素关的木箱：4px 精度的实心箱体 + 木板缝 + 铁角 + 朱砂封条，避免整块奶油色糊在一起
function pixelCrate(S, cx, baseY, w) {
  const x = cx - w / 2
  const top = baseY - 84
  const wood = '#C29A3A'
  const woodHi = '#F2C14E'
  const band = '#8C8C7A'
  const edge = '#3E3A55'
  const paper = '#F4ECD8'
  S.rect(x, top, w, 84, { fill: wood, stroke: edge })
  S.rect(x + 4, top + 4, w - 8, 8, { fill: woodHi, stroke: null })
  // 木板缝
  for (let i = 1; i < 4; i++) S.rect(x + 8, top + 14 + i * 16, w - 16, 4, { fill: band, stroke: null })
  // 左右铁箍
  S.rect(x + 10, top + 4, 8, 76, { fill: band, stroke: null })
  S.rect(x + w - 18, top + 4, 8, 76, { fill: band, stroke: null })
  // 斜撑
  S.line(x + 14, top + 20, x + w - 18, top + 70, { stroke: edge, lw: 8, alpha: 0.55 })
  // 四角包铁
  for (const [cx0, cy0] of [[x + 4, top + 4], [x + w - 20, top + 4], [x + 4, top + 64], [x + w - 20, top + 64]]) {
    S.rect(cx0, cy0, 16, 16, { fill: band, stroke: edge })
    S.rect(cx0 + 4, cy0 + 4, 8, 8, { fill: paper, stroke: null })
  }
  // 朱砂封条
  S.rect(cx - 14, top + 22, 28, 40, { fill: paper, stroke: edge })
  S.rect(cx - 6, top + 30, 12, 12, { fill: '#E05A47', stroke: null })
  S.rect(cx - 2, top + 34, 4, 4, { fill: paper, stroke: null })
}

function carry(S, scene, t) {
  const P = PAL[S.style]
  const m = scene.mech
  const p = m.p
  // 配重板
  plate(S, p.counter, m.balanced, { lamp: m.balanced ? 'on' : 'off' })
  // 终点案台
  plate(S, p.plate, m.done, { lamp: m.done ? 'on' : 'armed' })
  // 箱子
  const b = m.box
  const bx = b.x + b.w / 2
  const by = b.y
  if (S.style === 'pixel') {
    pixelCrate(S, bx, by, b.w)
  } else {
    const wood = S.style === 'ink' ? P.bg : P.brown
    const edge = S.style === 'ink' ? P.deep : P.line
    S.rect(bx - b.w / 2, by, b.w, 8, { fill: S.style === 'ink' ? P.ink : P.brown, stroke: edge, lw: 2, r: 3 })
    S.rect(bx - b.w / 2 + 6, by - 76, b.w - 12, 80, { fill: wood, stroke: edge, lw: 2, r: 6 })
    // 木板缝与铁箍
    for (let i = 1; i < 4; i++) S.line(bx - b.w / 2 + 10, by - 76 + i * 20, bx + b.w / 2 - 10, by - 76 + i * 20, { stroke: edge, lw: 1, alpha: 0.28 })
    for (const dx of [-b.w / 2 + 16, b.w / 2 - 16]) {
      S.rect(bx + dx - 5, by - 76, 10, 80, { fill: S.style === 'ink' ? P.ink : P.steel || P.grey, stroke: null, alpha: 0.5 })
      for (const yy of [-66, -40, -10]) S.circle(bx + dx, by + yy, 2.5, { fill: P.bg, alpha: 0.6, stroke: null })
    }
    // 绳耳
    S.line(bx - b.w / 2 + 2, by - 60, bx - b.w / 2 - 10, by - 44, { stroke: P.seal || P.danger, lw: 4 })
    S.line(bx + b.w / 2 - 2, by - 60, bx + b.w / 2 + 10, by - 44, { stroke: P.seal || P.danger, lw: 4 })
    // 符纸
    S.rect(bx - 16, by - 62, 32, 44, { fill: S.style === 'ink' ? P.bg : P.cream, stroke: edge, lw: 1, r: 2 })
    S.text('墨', bx, by - 36, 30, { fill: S.style === 'ink' ? P.deep : P.line, align: 'center', weight: 'bold', stamp: true })
  }
  // 倾斜警示
  if (m.carrier && !m.balanced) {
    const w = 150 * Math.min(1, m.imbT / p.tiltTime)
    S.rect(bx - 75, by - 118, 150, 10, { fill: P.bg, stroke: S.style === 'ink' ? P.deep : P.line, r: 4 })
    S.rect(bx - 72, by - 115, w, 4, { fill: P.seal || P.danger, stroke: null, r: 2 })
  }
  if (m.done && m.openT < 0.5) doorBlock(S, p.door, m.openT, 620)
  if (!m.done) doorBlock(S, p.door, 0, 620)
}

function doorBlock(S, d, openT, travel) {
  gate(S, d, openT, travel)
}

function morphMech(S, scene, t) {
  const P = PAL[S.style]
  const m = scene.mech
  const p = m.p
  plate(S, p.pad, false, { lamp: m.embodied ? 'on' : 'off' })
  plate(S, p.switch, m.done, { lamp: m.done ? 'on' : 'off' })
  if (m.plat) {
    const pl = m.plat
    S.rect(pl.x, pl.y, pl.w, pl.h, { fill: S.style === 'ink' ? P.ink : P.sun, stroke: S.style === 'ink' ? P.deep : P.line, r: 4 })
    // 桥板上的脸
    const cx = pl.x + pl.w / 2
    S.circle(cx - 18, pl.y + 10, 3, { fill: P.bg, stroke: null })
    S.circle(cx + 18, pl.y + 10, 3, { fill: P.bg, stroke: null })
    S.line(cx - 6, pl.y + 17, cx + 6, pl.y + 17, { stroke: P.bg, lw: 2 })
    for (let i = 0; i < 3; i++) S.line(pl.x + 14 + i * 18, pl.y + 4, pl.x + 14 + i * 18, pl.y + pl.h - 4, { stroke: P.bg, lw: 1, alpha: 0.5 })
  }
}

function rhythm(S, scene, t) {
  const P = PAL[S.style]
  const m = scene.mech
  for (const r of m.rollers) {
    const cx = r.x + r.w / 2
    const cy = r.y + r.h / 2
    const onBeat = m.onBeat
    S.rect(r.x, r.y, r.w, r.h, { fill: S.style === 'ink' ? P.ink : P.brown, stroke: S.style === 'ink' ? P.deep : P.line, lw: 2, r: 12 })
    S.rect(r.x + 8, r.y + 4, r.w - 16, 5, { fill: P.seal || P.sun, stroke: null, alpha: 0.9 })
    // 鼓钉
    for (let i = 0; i < 6; i++) {
      S.circle(r.x + 16 + i * ((r.w - 32) / 5), r.y + r.h - 5, 2.2, { fill: P.bg, alpha: 0.5, stroke: null })
    }
    // 鼓面
    S.circle(cx, cy, 9, { fill: onBeat ? P.seal || P.danger : P.bg, stroke: S.style === 'ink' ? P.deep : P.line, lw: 2 })
    if (onBeat) S.circle(cx, cy, 16 + pulse(t, 10) * 5, { fill: null, stroke: P.seal || P.danger, lw: 2, alpha: 0.8 })
  }
}

function liftMech(S, scene, t) {
  const P = PAL[S.style]
  const m = scene.mech
  const p = m.p
  const line = S.style === 'ink' ? P.deep : P.line
  const wood = S.style === 'ink' ? P.ink : P.brown
  const cx = p.pad.x + p.pad.w / 2
  const liftCx = p.lift.x + p.lift.w / 2
  const wheelY = p.pad.y - 150
  // 绞盘立柱与滑轮
  S.rect(cx - 8, wheelY, 16, p.pad.y - wheelY, { fill: wood, stroke: line, lw: 2, r: 3 })
  S.circle(cx, wheelY, 20, { fill: wood, stroke: line, lw: 3 })
  S.circle(cx, wheelY, 6, { fill: P.bg, stroke: line, lw: 2 })
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI + t * 0.6
    S.line(cx - Math.cos(a) * 17, wheelY - Math.sin(a) * 17, cx + Math.cos(a) * 17, wheelY + Math.sin(a) * 17, { stroke: P.grey, lw: 2, alpha: 0.4 })
  }
  // 绳子：立柱 → 滑轮 → 吊台
  S.line(cx, p.pad.y - 4, cx, wheelY + 18, { stroke: P.grey, lw: 3, alpha: 0.9 })
  S.line(cx, wheelY, liftCx, m.liftY + 6, { stroke: P.grey, lw: 3, alpha: 0.85 })
  S.circle(liftCx, m.liftY + 6, 6, { fill: P.seal || P.sun, stroke: line, lw: 2 })
  // 拉绳台
  plate(S, p.pad, m.rising, { lamp: m.rising ? 'on' : 'off' })
  // 吊台：木板 + 侧栏 + 绳结
  S.rect(p.lift.x, m.liftY, p.lift.w, p.lift.h, { fill: wood, stroke: line, lw: 2, r: 4 })
  for (let i = 1; i < 4; i++) S.line(p.lift.x + 8, m.liftY + (p.lift.h * i) / 4, p.lift.x + p.lift.w - 8, m.liftY + (p.lift.h * i) / 4, { stroke: P.bg, lw: 1, alpha: 0.25 })
  S.rect(p.lift.x + 6, m.liftY - 8, 6, 8, { fill: P.grey, stroke: null })
  S.rect(p.lift.x + p.lift.w - 12, m.liftY - 8, 6, 8, { fill: P.grey, stroke: null })
  S.line(p.lift.x + 14, m.liftY + 4, p.lift.x + p.lift.w - 14, m.liftY + 4, { stroke: P.seal || P.danger, lw: 3, alpha: 0.85 })
  // 插销
  S.rect(p.latch.x, p.latch.y - 12, p.latch.w, 12, { fill: wood, stroke: line, lw: 2, r: 3 })
  const lx = p.latch.x + p.latch.w / 2
  S.line(lx, p.latch.y - 12, lx + (m.latched ? 24 : -24), p.latch.y - 46, { stroke: line, lw: 5 })
  S.circle(lx + (m.latched ? 24 : -24), p.latch.y - 48, 9, { fill: m.latched ? P.seal : P.gold, stroke: line, lw: 2 })
  if (m.latched) S.circle(lx + 24, p.latch.y - 48, 24, { fill: P.seal, alpha: 0.15, stroke: null })
  if (m.latched && p.step) {
    S.rect(p.step.x, p.step.y, p.step.w, p.step.h, { fill: wood, stroke: line, lw: 2, r: 3 })
  }
}

function drops(S, scene, t) {
  const P = PAL[S.style]
  const m = scene.mech
  const p = m.p
  for (const key of Object.keys(p.pools)) {
    const pool = p.pools[key]
    S.rect(pool.x, pool.y, pool.w, pool.h, { fill: S.style === 'ink' ? P.ink : S.style === 'cartoon' ? P.brown : P.steel, stroke: S.style === 'ink' ? P.deep : P.line, r: 10 })
    S.rect(pool.x + 10, pool.y + 6, pool.w - 20, 12, { fill: P.deep || P.bg, stroke: null })
    S.rect(pool.x + 14, pool.y + 9, pool.w - 28, 3, { fill: P.seal || P.gold, stroke: null, alpha: 0.6 })
  }
  // 升降台
  const lift = p.lift
  if (m.raised) {
    S.rect(lift.x, m.liftY, lift.w, lift.h, { fill: S.style === 'ink' ? P.ink : P.sun, stroke: S.style === 'ink' ? P.deep : P.line, r: 4 })
    S.line(lift.x + 30, m.liftY + lift.h, lift.x + 30, 1000, { stroke: S.style === 'ink' ? P.grey : P.line, lw: 4 })
    S.line(lift.x + lift.w - 30, m.liftY + lift.h, lift.x + lift.w - 30, 1000, { stroke: S.style === 'ink' ? P.grey : P.line, lw: 4 })
  } else {
    S.rect(lift.x + 20, 1000, lift.w - 40, 16, { fill: P.grey || P.steel, alpha: 0.5, stroke: null })
  }
  // 墨滴
  for (const d of m.list) {
    if (d.state === 'rest') dropShape(S, d.x, d.y - 10, t)
    else if (d.state === 'flying') dropShape(S, d.x, d.y, t)
    else if (d.state === 'lost') {
      S.dash(true)
      S.circle(d.ox, d.oy - 10, 16, { fill: null, stroke: P.seal || P.danger, lw: 2 })
      S.dash(false)
    } else if (d.state === 'carried') {
      const c = scene.actors.find((a) => a.id === d.by)
      if (c) {
        const i = c.carry.indexOf(d)
        const ang = t * 3 + (i * Math.PI * 2) / Math.max(1, c.carry.length)
        dropShape(S, c.x + Math.cos(ang) * 30, c.y - 118 + Math.sin(ang) * 8, t)
      }
    }
  }
  // 共享计数牌属于 UI 层，统一由 hud.js 绘制（三种画风外观一致）
}

// UI 层的小字标签：机关名称、踏板用途。像素关里场景内文字会糊成马赛克，所以一律画在主画布上。
export function labelsFor(scene) {
  const p = scene.mech.p
  switch (scene.mech.kind) {
    case 'seesaw':
      return [{ text: '牛头配重 · 站上去压桥', x: p.plates.left.x + 70, y: p.plates.left.y - 66 }, { text: '远端踏板', x: p.plates.right.x + p.plates.right.w / 2, y: p.plates.right.y - 18 }]
    case 'syncDoor':
      return [{ text: '同步门', x: p.door.x + p.door.w / 2, y: p.door.y - 34 }]
    case 'rope':
      return [{ text: '岸锚', x: p.anchor.postX, y: 738 }, { text: '系绳点', x: p.tie.x + p.tie.w / 2, y: 738 }]
    case 'merge':
      return [{ text: '合体起点', x: p.startCircle.x, y: p.startCircle.y - 64 }, { text: '解粘终点', x: p.endCircle.x, y: p.endCircle.y - 64 }]
    case 'ghost':
      return [{ text: '虚影桥 · 只有影二能走', x: 990, y: 990 }]
    case 'teleport':
      return [{ text: '留守机关', x: p.holder.x + p.holder.w / 2, y: p.holder.y - 88 }, { text: '传送门', x: p.portalIn.x + p.portalIn.w / 2, y: p.portalIn.y - 20 }, { text: '高台开关', x: p.latch.x + p.latch.w / 2, y: p.latch.y - 50 }]
    case 'push':
      return [{ text: '左推力板', x: p.plates.L.x + p.plates.L.w / 2, y: p.plates.L.y - 106 }, { text: '右推力板', x: p.plates.R.x + p.plates.R.w / 2, y: p.plates.R.y - 106 }]
    case 'drops':
      return [{ text: '左岸池', x: p.pools.L.x + p.pools.L.w / 2, y: p.pools.L.y - 14 }, { text: '右岸池', x: p.pools.R.x + p.pools.R.w / 2, y: p.pools.R.y - 14 }]
    case 'carry':
      return [{ text: '扛箱位', x: p.box.x + p.box.w / 2, y: p.box.y - 108 }, { text: '配重板', x: p.counter.x + p.counter.w / 2, y: p.counter.y - 96 }, { text: '终点案台', x: p.plate.x + p.plate.w / 2, y: p.plate.y - 96 }]
    case 'morph':
      return [{ text: '化形台', x: p.pad.x + p.pad.w / 2, y: p.pad.y - 92 }, { text: '释放开关', x: p.switch.x + p.switch.w / 2, y: p.switch.y - 92 }]
    case 'rhythm':
      return [{ text: '跟着鼓点跳', x: 960, y: 196 }]
    case 'lift':
      return [{ text: '拉绳台', x: p.pad.x + p.pad.w / 2, y: p.pad.y - 108 }, { text: '插销', x: p.latch.x + p.latch.w / 2, y: p.latch.y - 64 }]
    default:
      return []
  }
}

function dropShape(S, x, y, t) {
  const P = PAL[S.style]
  const color = S.style === 'ink' ? P.deep : S.style === 'cartoon' ? P.line : P.cream
  S.circle(x, y, 14, { fill: color, stroke: null })
  S.poly([[x - 9, y - 9], [x, y - 26], [x + 9, y - 9]], { fill: color, stroke: null })
  S.circle(x - 5, y - 4, 4, { fill: P.bg, stroke: null })
  S.circle(x + 5, y + 5, 2, { fill: P.bg, stroke: null, alpha: 0.6 })
  void t
}

function richItem(S, scene, t) {
  const it = scene.rich && scene.rich.item
  if (!it) return
  const P = PAL[S.style]
  const x = it.x + it.dx
  const y = it.y + it.dy
  if (it.kind === 'ink') S.circle(x, y, 20 + pulse(t, 6) * 4, { fill: P.ink || P.cream, stroke: P.deep || P.danger, alpha: 0.85 })
  else S.rect(x - 18, y - 12, 36, 24, { fill: P.bg, stroke: P.line || P.cream, r: 2 })
}

export function drawMechanism(S, scene, t) {
  const fn = { seesaw, syncDoor, rope, merge, ghost, teleport, push, drops, carry, morph: morphMech, rhythm, lift: liftMech }[scene.mech.kind]
  if (fn) fn(S, scene, t)
  // 弹簧统一在机关层绘制，任意机关都能挂 0~n 个
  for (const s of scene.mech.springs || []) spring(S, s, t)
  richItem(S, scene, t)
}

// ---------------- 贴纸与装饰（素材层） ----------------
export function drawDecor(S, scene, t) {
  const P = PAL[S.style]
  for (const d of scene.level.decor || []) {
    if (d.type === 'sealRing') {
      // 悬挂朱砂符牌：一根细绳 + 木牌 + 流苏
      S.line(d.x, d.y - 64, d.x, d.y - 38, { stroke: S.style === 'ink' ? P.grey : P.line, lw: 2, alpha: 0.7 })
      S.circle(d.x, d.y - 66, 4, { fill: S.style === 'ink' ? P.grey : P.line, stroke: null, alpha: 0.7 })
      S.rect(d.x - 18, d.y - 38, 36, 52, { fill: P.seal || P.danger, stroke: S.style === 'ink' ? P.deep : P.line, lw: 2, r: 3 })
      S.rect(d.x - 11, d.y - 31, 22, 38, { fill: null, stroke: P.bg, lw: 2, r: 1, alpha: 0.85 })
      S.line(d.x - 6, d.y + 14, d.x, d.y + 24, { stroke: P.seal || P.danger, lw: 2, alpha: 0.85 })
      S.line(d.x + 6, d.y + 14, d.x, d.y + 24, { stroke: P.seal || P.danger, lw: 2, alpha: 0.85 })
    } else if (d.type === 'footprint') {
      for (let i = 0; i < 3; i++) {
        S.circle(d.x - 40 + i * 40, d.y + (i % 2 ? 8 : -4), 9, { fill: null, stroke: S.style === 'ink' ? P.grey : P.line, lw: 3 })
      }
    } else if (d.type === 'catFace') catFaceAt(S, d.x, d.y, 22)
    else if (d.type === 'doubao') {
      S.circle(d.x, d.y, 28, { fill: S.style === 'ink' ? P.bg : S.cream || P.pink, stroke: S.style === 'ink' ? P.deep : P.line, lw: 3 })
      S.circle(d.x - 9, d.y - 4, 2.6, { fill: P.deep || P.line, stroke: null })
      S.circle(d.x + 9, d.y - 4, 2.6, { fill: P.deep || P.line, stroke: null })
      S.line(d.x - 6, d.y + 8, d.x + 6, d.y + 8, { stroke: P.deep || P.line, lw: 2 })
      S.line(d.x + 26, d.y - 4, d.x + 40, d.y - 26, { stroke: S.style === 'ink' ? P.grey : P.line, lw: 4 })
      S.rect(d.x + 32, d.y - 48, 22, 24, { fill: P.gold || P.sun, stroke: S.style === 'ink' ? P.deep : P.line, r: 4 })
    } else if (d.type === 'lobster') {
      // 龙虾形推手：钳子扣在挡杆上
      S.line(d.x, d.y + 20, d.x + 30, d.y - 6, { stroke: S.style === 'ink' ? P.grey : P.brown, lw: 6 })
      S.circle(d.x + 36, d.y - 14, 12, { fill: P.seal || P.danger, stroke: S.style === 'ink' ? P.deep : P.line })
      S.line(d.x + 42, d.y - 22, d.x + 56, d.y - 34, { stroke: S.style === 'ink' ? P.deep : P.line, lw: 4 })
    } else if (d.type === 'reed') {
      for (let i = 0; i < 5; i++) {
        const x = d.x + i * 13 - 26
        const sway = Math.sin(t * 0.9 + i) * 5
        S.line(x, d.y + 30, x + sway + 4, d.y - 34 - i * 6, { stroke: S.style === 'ink' ? P.ink : P.green || P.line, lw: 2.5, alpha: 0.75 })
        S.ellipse(x + sway + 4, d.y - 40 - i * 6, 3, 7, { fill: P.seal || P.brown, stroke: null, alpha: 0.8 })
      }
    } else if (d.type === 'stone') {
      S.ellipse(d.x, d.y, 34, 18, { fill: S.style === 'ink' ? P.ink : P.steel || P.sky, stroke: S.style === 'ink' ? null : P.line, alpha: 0.5 })
      S.ellipse(d.x + 34, d.y + 6, 20, 12, { fill: S.style === 'ink' ? P.ink : P.steel || P.sky, stroke: S.style === 'ink' ? null : P.line, alpha: 0.4 })
      S.ellipse(d.x - 30, d.y + 8, 16, 10, { fill: S.style === 'ink' ? P.ink : P.steel || P.sky, stroke: S.style === 'ink' ? null : P.line, alpha: 0.35 })
    } else if (d.type === 'lantern') {
      S.line(d.x, d.y - 120, d.x, d.y - 66, { stroke: S.style === 'ink' ? P.grey : P.line, lw: 2 })
      S.ellipse(d.x, d.y - 44, 24, 26, { fill: P.seal || P.sun, stroke: S.style === 'ink' ? P.deep : P.line, alpha: 0.9 })
      S.rect(d.x - 14, d.y - 72, 28, 6, { fill: S.style === 'ink' ? P.ink : P.brown, stroke: null, r: 2 })
      S.rect(d.x - 14, d.y - 20, 28, 6, { fill: S.style === 'ink' ? P.ink : P.brown, stroke: null, r: 2 })
      S.line(d.x - 12, d.y - 44, d.x + 12, d.y - 44, { stroke: P.bg, lw: 2, alpha: 0.55 })
      S.circle(d.x, d.y - 44, 48, { fill: P.sun || P.gold, alpha: 0.10, stroke: null })
    } else if (d.type === 'bamboo') {
      for (let i = 0; i < 3; i++) {
        const x = d.x + i * 16
        S.line(x, d.y + 60, x + 6, d.y - 120 + i * 12, { stroke: S.style === 'ink' ? P.ink : P.green || P.line, lw: 5, alpha: 0.7 })
        for (let k = 1; k < 4; k++) S.line(x - 8, d.y - 120 + i * 12 + k * 42, x + 8, d.y - 120 + i * 12 + k * 42, { stroke: P.bg, lw: 2, alpha: 0.35 })
        S.ellipse(x + 20, d.y - 96 + i * 12, 14, 4, { fill: S.style === 'ink' ? P.grey : P.green || P.line, stroke: null, alpha: 0.6 })
      }
    }
  }
}

function catFaceAt(S, x, y, r) {
  const P = PAL[S.style]
  const line = S.style === 'ink' ? P.deep : P.line
  S.circle(x, y, r, { fill: S.style === 'ink' ? P.bg : P.pink, stroke: line, lw: 3 })
  S.poly([[x - r + 2, y - 6], [x - r + 8, y - r - 8], [x - 6, y - r + 4]], { fill: S.style === 'ink' ? P.bg : P.pink, stroke: line, lw: 3 })
  S.poly([[x + r - 2, y - 6], [x + r - 8, y - r - 8], [x + 6, y - r + 4]], { fill: S.style === 'ink' ? P.bg : P.pink, stroke: line, lw: 3 })
  // 委屈脸：八字眉
  S.line(x - 13, y - 10, x - 5, y - 6, { stroke: line, lw: 2 })
  S.line(x + 13, y - 10, x + 5, y - 6, { stroke: line, lw: 2 })
  S.circle(x - 8, y, 2.6, { fill: line, stroke: null })
  S.circle(x + 8, y, 2.6, { fill: line, stroke: null })
  S.poly([[x - 5, y + 10], [x + 5, y + 10], [x, y + 6]], { fill: null, stroke: line, lw: 2 })
}

// ---------------- 终点标记 ----------------
export function drawGoal(S, scene, t) {
  const P = PAL[S.style]
  const goal = scene.level.goal
  const z = goal && goal.zone
  if (!z) return
  const mark = goal.mark || [z.x + z.w / 2, z.y + z.h]
  const x = Math.min((scene.worldW || 1920) - 100, Math.max(100, mark[0]))
  const y = mark[1]
  const locked = !!goal.requires && !scene.mech[goal.requires]
  const open = !locked
  const glow = open ? 0.5 + pulse(t, 4) * 0.25 : 0.16

  // 地面归印：一圈细线 + 八个点
  S.circle(x, y - 26, 56, { fill: null, stroke: open ? P.seal || P.danger : P.grey || P.steel, lw: 2, alpha: open ? 0.55 : 0.3 })
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.25
    S.circle(x + Math.cos(a) * 56, y - 26 + Math.sin(a) * 14, 3, { fill: open ? P.seal || P.danger : P.grey || P.steel, stroke: null, alpha: 0.6 })
  }

  if (S.style === 'ink') {
    const post = P.ink
    const line = P.deep
    // 两根门柱
    S.rect(x - 86, y - 196, 16, 196, { fill: post, stroke: line, lw: 2, alpha: 0.88, r: 2 })
    S.rect(x + 70, y - 196, 16, 196, { fill: post, stroke: line, lw: 2, alpha: 0.88, r: 2 })
    // 横梁与飞檐
    S.line(x - 96, y - 190, x + 96, y - 190, { stroke: post, lw: 14, alpha: 0.9, fly: true })
    S.poly([[x - 118, y - 196], [x - 70, y - 216], [x + 70, y - 216], [x + 118, y - 196]], { fill: post, alpha: 0.82, stroke: line, lw: 2 })
    S.line(x - 112, y - 198, x - 72, y - 214, { stroke: P.bg, lw: 2, alpha: 0.35 })
    S.line(x + 72, y - 214, x + 112, y - 198, { stroke: P.bg, lw: 2, alpha: 0.35 })
    // 门楣小匾
    S.rect(x - 30, y - 216, 60, 22, { fill: P.seal, stroke: line, lw: 2, r: 2 })
    S.rect(x - 24, y - 211, 48, 12, { fill: null, stroke: P.bg, lw: 1, alpha: 0.6 })
    // 悬挂纸幡
    S.line(x, y - 210, x, y - 196, { stroke: line, lw: 2 })
    S.rect(x - 26, y - 196, 52, 104, { fill: P.bg, stroke: line, lw: 2, r: 2 })
    S.rect(x - 20, y - 188, 40, 88, { fill: null, stroke: P.grey, lw: 1, alpha: 0.35 })
    S.text('归', x, y - 146, 38, { fill: P.ink, weight: 'bold', align: 'center', stamp: true })
    // 灯笼
    for (const dx of [-58, 58]) {
      S.line(x + dx, y - 190, x + dx, y - 170, { stroke: line, lw: 2 })
      S.ellipse(x + dx, y - 154, 14, 17, { fill: P.seal, stroke: line, alpha: 0.95 })
      S.rect(x + dx - 9, y - 172, 18, 4, { fill: P.ink, stroke: null })
      S.rect(x + dx - 9, y - 140, 18, 4, { fill: P.ink, stroke: null })
      S.circle(x + dx, y - 154, 34, { fill: P.seal, alpha: glow * 0.16, stroke: null })
      S.line(x + dx - 9, y - 154, x + dx + 9, y - 154, { stroke: P.bg, lw: 1, alpha: 0.5 })
    }
    // 门前墨石
    S.ellipse(x - 70, y - 6, 26, 8, { fill: P.ink, alpha: 0.4, stroke: null })
    S.ellipse(x + 76, y - 6, 22, 7, { fill: P.ink, alpha: 0.32, stroke: null })
  } else if (S.style === 'cartoon') {
    const wood = P.brown
    S.rect(x - 82, y - 176, 16, 176, { fill: wood, stroke: P.line, lw: 3, r: 5 })
    S.rect(x + 66, y - 176, 16, 176, { fill: wood, stroke: P.line, lw: 3, r: 5 })
    S.rect(x - 98, y - 196, 196, 22, { fill: P.pink, stroke: P.line, lw: 3, r: 8 })
    // 条纹雨棚
    for (let i = 0; i < 7; i++) {
      S.poly([[x - 98 + i * 28, y - 174], [x - 84 + i * 28, y - 174], [x - 70 + i * 28, y - 152], [x - 84 + i * 28, y - 152]], { fill: i % 2 ? P.bg : P.sun, stroke: P.line, lw: 2 })
    }
    // 招牌
    S.rect(x - 34, y - 214, 68, 34, { fill: P.bg, stroke: P.line, lw: 3, r: 6 })
    S.text('归', x, y - 190, 26, { fill: P.seal, weight: 'bold', align: 'center', stamp: true })
    // 气球
    for (const [dx, dy, col] of [[-52, -214, P.sun], [54, -226, P.pink]]) {
      S.line(x + dx, y - 190, x + dx + 6, y + dy + 24, { stroke: P.line, lw: 2 })
      S.circle(x + dx, y + dy, 16, { fill: col, stroke: P.line, lw: 3 })
      S.circle(x + dx - 5, y + dy - 5, 4, { fill: P.bg, stroke: null, alpha: 0.8 })
    }
    // 花环
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2
      S.circle(x + Math.cos(a) * 62, y - 8 + Math.sin(a) * 14, 5, { fill: i % 2 ? P.pink : P.sun, stroke: null, alpha: 0.85 })
    }
    S.circle(x, y - 176, 60, { fill: P.sun, alpha: glow * 0.12, stroke: null })
  } else {
    const stone = '#7A8B9C'
    const dark = '#566573'
    S.rect(x - 76, y - 180, 20, 180, { fill: stone, stroke: null })
    S.rect(x + 56, y - 180, 20, 180, { fill: stone, stroke: null })
    S.rect(x - 92, y - 198, 184, 24, { fill: dark, stroke: null })
    for (let i = 0; i < 5; i++) S.rect(x - 88 + i * 36, y - 190, 22, 8, { fill: PAL.pixel.cream, stroke: null })
    // 像素旗
    S.rect(x - 2, y - 240, 6, 60, { fill: dark, stroke: null })
    S.poly([[x + 4, y - 240], [x + 64, y - 228], [x + 4, y - 210]], { fill: PAL.pixel.danger, stroke: null, alpha: 0.95 })
    S.rect(x - 30, y - 180, 60, 92, { fill: '#23364F', stroke: null })
    S.rect(x - 20, y - 170, 40, 72, { fill: '#31465F', stroke: null })
    S.text('归', x, y - 128, 30, { fill: PAL.pixel.cream, weight: 'bold', align: 'center', stamp: true })
    // 火把
    for (const dx of [-58, 58]) {
      S.rect(x + dx - 5, y - 176, 10, 30, { fill: dark, stroke: null })
      S.circle(x + dx, y - 186, 12 + pulse(t, 6) * 4, { fill: PAL.pixel.gold, stroke: null })
      S.circle(x + dx, y - 186, 6, { fill: PAL.pixel.cream, stroke: null })
      S.circle(x + dx, y - 186, 40, { fill: PAL.pixel.gold, alpha: glow * 0.12, stroke: null })
    }
  }
}

export { sceneShake }

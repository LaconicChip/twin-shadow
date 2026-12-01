// 三画风场景渲染器：ink / cartoon / pixel。
// 机关绘制代码是画风无关的，只调用画笔原语（rect / line / circle / poly / text）；
// 水墨用晕染阴影，卡通用 4px 圆角厚描边，像素画在 1/8 分辨率离屏上画再无抗锯齿放大，并做 16 色量化。
import { VIEW_W, VIEW_H } from '../game/constants.js'
import { shakeOffset } from '../game/particles.js'
import { drawMechanism, drawDecor, drawGoal } from './mechs.js'

export const PAL = {
  ink: { bg: '#F3EAD7', ink: '#1A1918', grey: '#6E6A61', mist: '#A8B8B2', seal: '#B8352B', deep: '#0B0A09' },
  cartoon: { bg: '#FFF6E5', pink: '#F2A6A6', sky: '#8FC7D6', sun: '#F2C14E', brown: '#8C5A3C', line: '#3A2A22' },
  pixel: { bg: '#1B2A41', cream: '#E8D8B0', danger: '#E05A47', green: '#6B8E5A', steel: '#7A8B9C', gold: '#F2C14E' },
}

const FONT = '"Songti SC","STSong","SimSun","Noto Serif CJK SC","Source Han Serif SC",serif'

function hexToRgb(h) {
  const n = parseInt(h.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const PIXEL_PALETTE = [
  '#1B2A41', '#2A3D57', '#0D1420', '#E8D8B0', '#C9B890', '#F4ECD8', '#E05A47', '#A83F32',
  '#6B8E5A', '#4C6840', '#7A8B9C', '#566573', '#F2C14E', '#C29A3A', '#8C8C7A', '#3E3A55',
].map(hexToRgb)

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.lineTo(x + w - rr, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr)
  ctx.lineTo(x + w, y + h - rr)
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h)
  ctx.lineTo(x + rr, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr)
  ctx.lineTo(x, y + rr)
  ctx.quadraticCurveTo(x, y, x + rr, y)
  ctx.closePath()
}

function vectorBrush(ctx, style) {
  const ink = style === 'ink'
  const P = PAL[style]
  const baseLw = ink ? 2 : 4
  const lineFill = ink ? P.ink : P.line
  const plateFill = ink ? P.ink : P.sky

  function pathPoly(pts) {
    ctx.beginPath()
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.closePath()
  }
  function paint(o, fill, fillAlpha) {
    const f = 'fill' in o ? o.fill : fill
    if (f !== null && f !== undefined) {
      ctx.globalAlpha = o.alpha ?? fillAlpha
      if (o.radial) {
        const gg = ctx.createRadialGradient(o.cx, o.cy, 0, o.cx, o.cy, o.r)
        gg.addColorStop(0, o.radial[0])
        gg.addColorStop(1, o.radial[1])
        ctx.fillStyle = gg
      } else if (o.grad) {
        const gg = ctx.createLinearGradient(0, o.grad[0], 0, o.grad[1])
        gg.addColorStop(0, o.grad[2])
        gg.addColorStop(1, f)
        ctx.fillStyle = gg
      } else {
        ctx.fillStyle = f
      }
      if (ink) {
        ctx.shadowColor = o.grad ? o.grad[2] : f
        ctx.shadowBlur = o.soft ?? 12
      }
      ctx.fill()
      ctx.shadowBlur = 0
    }
    if ('stroke' in o ? o.stroke !== null : true) {
      ctx.globalAlpha = o.strokeAlpha ?? 1
      ctx.strokeStyle = o.stroke || (ink ? P.deep : P.line)
      ctx.lineWidth = o.lw || (ink ? 2 : 4)
      ctx.lineJoin = 'round'
      ctx.lineCap = 'round'
      ctx.stroke()
    }
  }
  return {
    style,
    begin() {
      ctx.save()
      ctx.lineJoin = 'round'
      ctx.lineCap = 'round'
      ctx.fillStyle = P.bg
      ctx.fillRect(0, 0, VIEW_W, VIEW_H)
    },
    end() {
      ctx.restore()
    },
    setCamera(x) {
      ctx.translate(-x, 0)
    },
    rect(x, y, w, h, o = {}) {
      ctx.save()
      roundRectPath(ctx, x, y, w, h, o.r ?? (ink ? 3 : 12))
      paint(o, o.plate ? plateFill : lineFill, ink ? 0.68 : 1)
      ctx.restore()
    },
    line(x1, y1, x2, y2, o = {}) {
      ctx.save()
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
      paint({ ...o, fill: null, lw: o.lw || baseLw }, null, 1)
      if (ink && (o.fly || o.lw >= 5)) {
        // 飞白：主笔上刮两道纸色细丝
        ctx.globalAlpha = 0.45
        ctx.strokeStyle = P.bg
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(x1 + 3, y1 + 1)
        ctx.lineTo(x2 - 2, y2 + 1)
        ctx.stroke()
      }
      ctx.restore()
    },
    circle(cx, cy, r, o = {}) {
      ctx.save()
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      paint({ ...o, cx, cy, r }, lineFill, ink ? 0.7 : 1)
      ctx.restore()
    },
    poly(pts, o = {}) {
      ctx.save()
      pathPoly(pts)
      paint(o, lineFill, ink ? 0.7 : 1)
      ctx.restore()
    },
    ellipse(cx, cy, rx, ry, o = {}) {
      ctx.save()
      ctx.beginPath()
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
      paint(o, lineFill, ink ? 0.7 : 1)
      ctx.restore()
    },
    // 场景内的小字标签统一由 UI 层绘制（三种画风下外观一致），这里只给背景印章用
    text(str, x, y, size, o = {}) {
      if (!o.stamp) return
      ctx.save()
      ctx.globalAlpha = o.alpha ?? 1
      ctx.fillStyle = o.fill || (ink ? P.deep : P.line)
      ctx.font = `${o.weight || 'normal'} ${size}px ${FONT}`
      ctx.textAlign = o.align || 'left'
      ctx.textBaseline = o.baseline || 'alphabetic'
      ctx.fillText(str, x, y)
      ctx.restore()
    },
    dash(on) {
      ctx.setLineDash(on ? [10, 10] : [])
    },
  }
}

// 像素画最小单位：4px。比 v2 的 8px 细一倍，箱子、机关轮廓不再糊成色块。
const PXS = 4
let offscreen = null
let quantLut = null
function pixelBrush(ctx) {
  if (!offscreen) offscreen = { canvas: null, ctx: null }
  if (!offscreen.canvas) {
    const c = typeof document !== 'undefined' ? document.createElement('canvas') : null
    if (!c) return vectorBrush(ctx, 'cartoon')
    c.width = VIEW_W / PXS
    c.height = VIEW_H / PXS
    offscreen.canvas = c
    offscreen.ctx = c.getContext('2d', { willReadFrequently: true })
  }
  const P = PAL.pixel
  const o = offscreen.ctx
  o.setTransform(1 / PXS, 0, 0, 1 / PXS, 0, 0)
  o.globalAlpha = 1
  o.imageSmoothingEnabled = false
  o.fillStyle = P.bg
  o.fillRect(0, 0, VIEW_W, VIEW_H)
  let camX = 0
  const s4 = (v) => Math.round(v / PXS) * PXS
  // 统一吸到 4px 网格；旧版大块吸 32px，横向镜头滚动时会整块跳格
  const sGrid = (v) => s4(v)
  const lw4 = (lw) => Math.max(PXS, Math.round((lw || PXS) / PXS) * PXS)
  function level(alpha) {
    if (alpha == null || alpha >= 0.85) return 1
    if (alpha >= 0.5) return 0.5
    if (alpha >= 0.2) return 0.25
    return 0
  }
  return {
    style: 'pixel',
    begin() {},
    end() {},
    setCamera(x) {
      camX = Math.round(x / PXS) * PXS
    },
    rect(x, y, w, h, opt = {}) {
      const coarse = w > 64 && h > 64
      x = sGrid(x - camX, coarse)
      y = sGrid(y, coarse)
      w = sGrid(w, coarse)
      h = sGrid(h, coarse)
      o.globalAlpha = level(opt.alpha)
      if (opt.fill !== null) {
        o.fillStyle = opt.fill || P.cream
        o.fillRect(x, y, w, h)
      }
      if (opt.stroke !== null && opt.stroke !== false) {
        o.globalAlpha = 1
        o.strokeStyle = opt.stroke || P.cream
        o.lineWidth = PXS
        o.strokeRect(x + PXS / 2, y + PXS / 2, w - PXS, h - PXS)
      }
    },
    line(x1, y1, x2, y2, opt = {}) {
      const w = lw4(opt.lw)
      const len = Math.hypot(x2 - x1, y2 - y1)
      const n = Math.max(1, Math.ceil(len / PXS))
      x1 -= camX
      x2 -= camX
      o.globalAlpha = level(opt.alpha)
      o.fillStyle = opt.stroke || P.cream
      for (let i = 0; i <= n; i++) {
        const t = i / n
        o.fillRect(s4(x1 + (x2 - x1) * t - w / 2), s4(y1 + (y2 - y1) * t - w / 2), w, w)
      }
    },
    circle(cx, cy, r, opt = {}) {
      cx -= camX
      o.globalAlpha = level(opt.alpha)
      o.fillStyle = opt.fill || P.cream
      const rr = s4(r)
      for (let yy = cy - rr; yy <= cy + rr; yy += PXS) {
        for (let xx = cx - rr; xx <= cx + rr; xx += PXS) {
          const d = Math.hypot(xx + PXS / 2 - cx, yy + PXS / 2 - cy)
          if (opt.fill !== null && d <= rr) o.fillRect(xx, yy, PXS, PXS)
          else if (opt.fill === null && d <= rr && d >= rr - PXS) {
            o.fillStyle = opt.stroke || P.cream
            o.fillRect(xx, yy, PXS, PXS)
          }
        }
      }
    },
    poly(pts, opt = {}) {
      o.globalAlpha = level(opt.alpha)
      o.fillStyle = opt.fill || P.cream
      o.beginPath()
      pts.forEach(([x, y], i) => (i ? o.lineTo(x - camX, y) : o.moveTo(x - camX, y)))
      o.closePath()
      o.fill()
    },
    ellipse(cx, cy, rx, ry, opt = {}) {
      o.globalAlpha = level(opt.alpha)
      o.fillStyle = opt.fill || P.cream
      o.beginPath()
      o.ellipse(cx - camX, cy, rx, ry, 0, 0, Math.PI * 2)
      o.fill()
    },
    text() {},
    dash() {},
    finish() {
      // 硬边 + 16 色量化。5bit RGB 查表，避免每帧逐像素找最近色。
      if (!quantLut) quantLut = new Int16Array(32768).fill(-1)
      const img = o.getImageData(0, 0, VIEW_W / PXS, VIEW_H / PXS)
      const d = img.data
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < 128) {
          d[i + 3] = 0
          continue
        }
        const key = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3)
        let idx = quantLut[key]
        if (idx < 0) {
          let best = 0
          let bd = Infinity
          for (let k = 0; k < PIXEL_PALETTE.length; k++) {
            const p = PIXEL_PALETTE[k]
            const dd = (p[0] - d[i]) ** 2 + (p[1] - d[i + 1]) ** 2 + (p[2] - d[i + 2]) ** 2
            if (dd < bd) {
              bd = dd
              best = k
            }
          }
          idx = best
          quantLut[key] = idx
        }
        const p = PIXEL_PALETTE[idx]
        d[i] = p[0]
        d[i + 1] = p[1]
        d[i + 2] = p[2]
        d[i + 3] = 255
      }
      o.putImageData(img, 0, 0)
      ctx.save()
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(offscreen.canvas, 0, 0, VIEW_W, VIEW_H)
      ctx.restore()
    },
  }
}

export function makeBrush(ctx, style) {
  return style === 'pixel' ? pixelBrush(ctx) : vectorBrush(ctx, style)
}

// ---------------- 场景 ----------------
export function sceneShake(scene) {
  const s = shakeOffset(scene.particles)
  if (scene.glitchT > 0) {
    return { x: s.x + (Math.random() - 0.5) * 24, y: s.y + (Math.random() - 0.5) * 24 }
  }
  return s
}

const seeded = (n) => {
  // 稳定的伪随机，用于背景装饰，避免每帧跳动
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return v - Math.floor(v)
}

function cloudCluster(S, cx, cy, s, P) {
  const puffs = [[-54, 8, 26], [-22, -6, 34], [20, -2, 30], [56, 10, 24], [0, 18, 30], [-80, 18, 17], [82, 20, 17]]
  for (const [dx, dy, r] of puffs) S.circle(cx + dx * s, cy + dy * s, (r + 3) * s, { fill: P.line, stroke: null })
  for (const [dx, dy, r] of puffs) S.circle(cx + dx * s, cy + dy * s, r * s, { fill: P.bg, stroke: null })
  for (const [dx, dy, r] of puffs) S.circle(cx + dx * s, cy + (dy + 10) * s, (r - 9) * s, { fill: P.sky, alpha: 0.35, stroke: null })
  S.circle(cx - 20 * s, cy - 18 * s, 15 * s, { fill: '#FFFDF6', alpha: 0.75, stroke: null })
  S.circle(cx + 24 * s, cy - 12 * s, 10 * s, { fill: '#FFFDF6', alpha: 0.55, stroke: null })
}

function cartoonTree(S, tx, ty, s, P) {
  const puffs = [[0, -96, 38], [-32, -76, 30], [32, -76, 30], [-14, -120, 26], [18, -116, 24], [0, -60, 26]]
  for (const [dx, dy, r] of puffs) S.circle(tx + dx * s, ty + dy * s, (r + 4) * s, { fill: P.line, stroke: null })
  for (const [dx, dy, r] of puffs) S.circle(tx + dx * s, ty + dy * s, r * s, { fill: P.green || P.sky, stroke: null })
  for (const [dx, dy, r] of puffs) S.circle(tx + dx * s, ty + (dy + 10) * s, (r - 10) * s, { fill: P.sky, alpha: 0.3, stroke: null })
  S.circle(tx - 18 * s, ty - 112 * s, 12 * s, { fill: '#FFFDF6', alpha: 0.55, stroke: null })
  S.rect(tx - 8 * s, ty - 70 * s, 16 * s, 74 * s, { fill: P.brown, stroke: P.line, lw: 3, r: 4 })
  S.rect(tx - 4 * s, ty - 66 * s, 4 * s, 60 * s, { fill: P.sun, stroke: null, alpha: 0.35 })
  for (const [dx, dy] of [[-20, -92], [16, -84], [4, -66]]) {
    S.circle(tx + dx * s, ty + dy * s, 5 * s, { fill: P.seal, stroke: P.line, lw: 2, alpha: 0.85 })
  }
}

function inkPine(S, x, y, s, P) {
  S.line(x, y, x + 3 * s, y - 118 * s, { stroke: P.ink, lw: 3, alpha: 0.2 })
  for (let i = 0; i < 4; i++) {
    const yy = y - 34 * s - i * 24 * s
    const w = (46 - i * 8) * s
    S.line(x - w, yy + 4 * s, x + w, yy - 2 * s, { stroke: P.ink, lw: 3, alpha: 0.17 })
    S.line(x - w * 0.55, yy - 4 * s, x + w * 0.55, yy - 8 * s, { stroke: P.ink, lw: 2, alpha: 0.13 })
  }
}

function drawBackdrop(S, scene, t) {
  const P = PAL[S.style]
  if (S.style === 'ink') {
    // 远山：多层起伏的山脊，山脚浓、山顶淡
    const far = [[420, 880], [560, 700], [700, 560], [820, 470], [920, 500], [1020, 620], [1140, 790], [1220, 880]]
    const left = [[-160, 880], [20, 660], [140, 470], [230, 350], [300, 292], [366, 330], [440, 430], [540, 570], [640, 720], [720, 880]]
    const right = [[1040, 880], [1200, 690], [1320, 510], [1420, 376], [1512, 282], [1586, 306], [1672, 410], [1770, 570], [1880, 750], [1990, 880]]
    S.poly(far, { fill: 'rgba(58,46,34,.08)', grad: [470, 880, 'rgba(58,46,34,0)'], alpha: 1, stroke: null })
    S.poly(left, { fill: 'rgba(58,46,34,.15)', grad: [292, 880, 'rgba(58,46,34,0)'], alpha: 1, stroke: null })
    S.poly(right, { fill: 'rgba(58,46,34,.19)', grad: [282, 880, 'rgba(58,46,34,0)'], alpha: 1, stroke: null })
    // 塔影：立在远山脊线上，三层飞檐
    const px = 980
    for (let i = 0; i < 3; i++) {
      const baseY = 470 - i * 56
      const roofW = 116 - i * 20
      const bodyH = 34
      S.rect(px - roofW * 0.30, baseY - bodyH, roofW * 0.60, bodyH, { fill: P.ink, alpha: 0.1, stroke: null, r: 2 })
      S.poly([
        [px - roofW / 2, baseY - bodyH],
        [px - roofW / 2 + 20, baseY - bodyH - 12],
        [px + roofW / 2 - 20, baseY - bodyH - 12],
        [px + roofW / 2, baseY - bodyH],
      ], { fill: P.ink, alpha: 0.12, stroke: null })
    }
    S.line(px, 240, px, 288, { stroke: P.ink, lw: 3, alpha: 0.12 })
    S.circle(px, 236, 4, { fill: P.ink, alpha: 0.14, stroke: null })
    // 山石飞白
    for (let i = 0; i < 7; i++) {
      const mx = 120 + seeded(i + 3) * 1500
      const my = 420 + seeded(i + 21) * 340
      S.line(mx, my, mx + 24 + seeded(i) * 40, my + 2, { stroke: P.ink, lw: 2, alpha: 0.05 })
    }
    // 淡日
    S.circle(1520, 196, 170, { fill: P.ink, radial: ['rgba(58,46,34,.075)', 'rgba(58,46,34,0)'], alpha: 1, stroke: null, soft: 0 })
    if (scene.level.id === 'final') {
      // 终章专属：一轮朱砂大日 + 两道墨带
      S.circle(960, 250, 260, { fill: P.seal, radial: ['rgba(176,58,44,.10)', 'rgba(176,58,44,0)'], alpha: 1, stroke: null, soft: 0 })
      S.circle(960, 250, 96, { fill: P.seal, alpha: 0.12, stroke: null })
      S.line(640, 250, 1280, 250, { stroke: P.seal, lw: 2, alpha: 0.18 })
      S.line(180, 120, 760, 96, { stroke: P.grey, lw: 3, alpha: 0.22, fly: true })
      S.line(1180, 80, 1740, 112, { stroke: P.grey, lw: 3, alpha: 0.18, fly: true })
    }
    // 雾带
    S.rect(0, 560, 1920, 180, { fill: 'rgba(241,231,211,0)', grad: [560, 740, 'rgba(241,231,211,.86)'], alpha: 1, stroke: null })
    // 画面底部压深，让岸与水面有承托
    S.rect(0, 820, 1920, 260, { fill: 'rgba(58,46,34,.10)', grad: [820, 1080, 'rgba(58,46,34,0)'], alpha: 1, stroke: null })
    // 飞鸟
    const bx = 250 + Math.sin(t * 0.2) * 16
    for (const [dx, dy, s] of [[0, 0, 1], [44, -12, 0.8], [82, 6, 0.62]]) {
      S.line(bx + dx - 10 * s, 176 + dy, bx + dx, 170 + dy, { stroke: P.grey, lw: 2, alpha: 0.38 })
      S.line(bx + dx, 170 + dy, bx + dx + 10 * s, 176 + dy, { stroke: P.grey, lw: 2, alpha: 0.38 })
    }
    // 山脊松影
    inkPine(S, 332, 560, 1.1, P)
    inkPine(S, 1460, 470, 1.3, P)
    inkPine(S, 1600, 610, 0.9, P)
    // 远处村落
    for (const [hx, hy, hw] of [[1180, 660, 96], [1288, 676, 72], [1080, 690, 64]]) {
      S.rect(hx, hy, hw, 46, { fill: P.ink, alpha: 0.12, stroke: null })
      S.poly([[hx - 12, hy], [hx + hw / 2, hy - 30], [hx + hw + 12, hy]], { fill: P.ink, alpha: 0.17, stroke: null })
      S.rect(hx + hw / 2 - 6, hy + 18, 12, 28, { fill: P.bg, alpha: 0.4, stroke: null })
    }
    // 山谷细瀑
    S.rect(744, 470, 10, 250, { fill: P.bg, alpha: 0.28, stroke: null })
    S.line(749, 470, 752, 720, { stroke: P.bg, lw: 2, alpha: 0.5 })
    for (let i = 0; i < 6; i++) S.circle(748 + seeded(i) * 16 - 8, 720 + i * 12, 3, { fill: P.bg, alpha: 0.28, stroke: null })
    // 飘带
    S.line(150, 236, 600, 208, { stroke: P.grey, lw: 4, alpha: 0.18, fly: true })
  } else if (S.style === 'cartoon') {
    // 天光晕
    for (const [r, a] of [[190, 0.10], [140, 0.14], [96, 0.2]]) {
      S.circle(1560, 190, r, { fill: P.sun, alpha: a, stroke: null })
    }
    S.circle(1560, 190, 74, { fill: P.sun, alpha: 0.95, stroke: P.line, lw: 4 })
    // 云：多团叠出轮廓，再压亮面
    cloudCluster(S, 292, 208, 1, P)
    cloudCluster(S, 1110, 252, 0.82, P)
    cloudCluster(S, 760, 148, 0.55, P)
    // 飞鸟
    for (const [bx0, by0, s] of [[560, 150, 0.8], [610, 138, 0.6], [700, 176, 0.7]]) {
      S.line(bx0 - 9 * s, by0, bx0, by0 - 6 * s, { stroke: P.line, lw: 2, alpha: 0.55 })
      S.line(bx0, by0 - 6 * s, bx0 + 9 * s, by0, { stroke: P.line, lw: 2, alpha: 0.55 })
    }
    // 远山：圆润的丘陵，带描边
    S.ellipse(360, 860, 380, 240, { fill: P.sky, alpha: 0.55, stroke: null })
    S.ellipse(360, 830, 330, 190, { fill: P.bg, alpha: 0.22, stroke: null })
    S.ellipse(1560, 880, 420, 250, { fill: P.pink, alpha: 0.5, stroke: null })
    S.ellipse(1560, 850, 360, 200, { fill: P.bg, alpha: 0.2, stroke: null })
    S.ellipse(980, 900, 320, 200, { fill: P.sun, alpha: 0.22, stroke: null })
    // 小房子
    S.rect(820, 640, 120, 90, { fill: P.bg, stroke: P.line, lw: 4, r: 6 })
    S.poly([[800, 644], [880, 584], [960, 644]], { fill: P.pink, stroke: P.line, lw: 4 })
    S.line(822, 630, 878, 594, { stroke: P.bg, lw: 3, alpha: 0.5 })
    S.rect(850, 676, 34, 54, { fill: P.brown, stroke: P.line, lw: 3, r: 3 })
    S.rect(900, 668, 24, 24, { fill: P.sun, stroke: P.line, lw: 3, r: 3 })
    S.line(912, 668, 912, 692, { stroke: P.line, lw: 2 })
    S.line(900, 680, 924, 680, { stroke: P.line, lw: 2 })
    S.circle(884, 566, 9, { fill: P.bg, stroke: null, alpha: 0.7 })
    S.circle(896, 552, 12, { fill: P.bg, stroke: null, alpha: 0.55 })
    // 树
    cartoonTree(S, 236, 800, 1, P)
    cartoonTree(S, 340, 822, 0.72, P)
    cartoonTree(S, 1710, 818, 1.05, P)
    cartoonTree(S, 1290, 838, 0.62, P)
    // 风车
    S.poly([[1648, 790], [1676, 610], [1704, 790]], { fill: P.bg, stroke: P.line, lw: 4 })
    S.circle(1676, 632, 10, { fill: P.pink, stroke: P.line, lw: 3 })
    for (let i = 0; i < 4; i++) {
      const a = i * (Math.PI / 2) + t * 0.3
      S.line(1676, 632, 1676 + Math.cos(a) * 54, 632 + Math.sin(a) * 54, { stroke: P.line, lw: 5 })
      S.line(1676 + Math.cos(a) * 30, 632 + Math.sin(a) * 30, 1676 + Math.cos(a) * 44, 632 + Math.sin(a) * 44, { stroke: P.bg, lw: 7 })
    }
    // 热气球
    const bx = 420 + Math.sin(t * 0.4) * 16
    S.circle(bx, 380 + Math.cos(t * 0.3) * 8, 42, { fill: P.pink, stroke: P.line, lw: 4 })
    S.line(bx, 344, bx, 414, { stroke: P.bg, lw: 3, alpha: 0.8 })
    S.line(bx - 30, 360, bx + 30, 396, { stroke: P.bg, lw: 2, alpha: 0.5 })
    S.rect(bx - 10, 424, 20, 16, { fill: P.brown, stroke: P.line, lw: 3, r: 3 })
    S.line(bx - 24, 404, bx - 10, 424, { stroke: P.line, lw: 2 })
    S.line(bx + 24, 404, bx + 10, 424, { stroke: P.line, lw: 2 })
    // 栅栏
    for (let i = 0; i < 9; i++) {
      const fx = 1050 + i * 42
      S.rect(fx, 792, 6, 38, { fill: P.bg, stroke: P.line, lw: 2, r: 2 })
    }
    S.line(1046, 806, 1420, 806, { stroke: P.line, lw: 2, alpha: 0.55 })
    S.line(1046, 820, 1420, 820, { stroke: P.line, lw: 2, alpha: 0.45 })
    // 花
    for (let i = 0; i < 12; i++) {
      const fx = 80 + seeded(i) * 1760
      const fy = 820 + seeded(i + 7) * 40
      S.line(fx, fy, fx, fy - 16, { stroke: P.green || P.line, lw: 2, alpha: 0.55 })
      S.circle(fx, fy - 20, 4, { fill: i % 2 ? P.pink : P.sun, stroke: null, alpha: 0.8 })
    }
    // 草叶
    for (let i = 0; i < 14; i++) {
      const x = 60 + i * 136 + seeded(i) * 40
      const h = 26 + seeded(i + 9) * 26
      S.line(x, 900, x + 6, 900 - h, { stroke: P.green || P.line, lw: 4, alpha: 0.5 })
    }
  } else {
    // 像素夜空：横向色带 + 星星 + 月亮
    const bands = ['#1B2A41', '#22344E', '#2A3D57', '#31465F']
    for (let i = 0; i < bands.length; i++) S.rect(0, i * 120, 1920, 122, { fill: bands[i], stroke: null })
    for (let i = 0; i < 20; i++) {
      const x = 40 + seeded(i) * 1830
      const y = 40 + seeded(i + 40) * 430
      const tw = 0.3 + 0.25 * Math.abs(Math.sin(t * 1.3 + i))
      const s = i % 5 === 0 ? 8 : 4
      S.rect(x, y, s, s, { fill: PAL.pixel.cream, alpha: tw, stroke: null })
    }
    // 月亮：外圈冷光
    S.circle(1250, 170, 118, { fill: PAL.pixel.cream, alpha: 0.04, stroke: null })
    S.circle(1250, 170, 92, { fill: PAL.pixel.cream, alpha: 0.06, stroke: null })
    S.circle(1250, 170, 70, { fill: PAL.pixel.cream, stroke: null })
    S.circle(1226, 160, 13, { fill: '#C9B890', stroke: null })
    S.circle(1274, 194, 9, { fill: '#C9B890', stroke: null })
    S.circle(1250, 208, 6, { fill: '#C9B890', stroke: null })
    // 远山：阶梯状像素山
    const steps = (pts) => S.poly(pts, { fill: '#2A3D57', stroke: null })
    steps([[-40, 780], [40, 700], [120, 620], [200, 560], [280, 620], [360, 700], [440, 780]])
    steps([[340, 780], [440, 640], [540, 540], [640, 620], [720, 780]])
    steps([[1180, 780], [1280, 660], [1400, 540], [1520, 620], [1620, 700], [1740, 780]])
    S.poly([[1100, 780], [1240, 620], [1380, 780]], { fill: '#31465F', stroke: null })
    // 山体高光
    for (const [hx, hy, hw, hh] of [[180, 600, 40, 10], [470, 590, 34, 8], [1360, 600, 44, 10]]) {
      S.rect(hx, hy, hw, hh, { fill: '#3E5670', stroke: null })
    }
    // 山谷瀑布
    S.rect(1060, 520, 28, 260, { fill: '#566573', stroke: null })
    for (let i = 0; i < 8; i++) S.rect(1064 + (i % 2) * 10, 530 + i * 30, 8, 22, { fill: '#9AA8B8', alpha: 0.7, stroke: null })
    S.rect(1048, 774, 52, 8, { fill: '#9AA8B8', alpha: 0.5, stroke: null })
    // 城堡剪影
    const cx0 = 900
    S.rect(cx0, 470, 120, 200, { fill: '#23364F', stroke: null })
    S.rect(cx0 - 30, 520, 40, 150, { fill: '#23364F', stroke: null })
    S.rect(cx0 + 110, 500, 44, 170, { fill: '#23364F', stroke: null })
    S.rect(cx0 - 62, 560, 32, 110, { fill: '#23364F', stroke: null })
    S.rect(cx0 + 154, 548, 34, 122, { fill: '#23364F', stroke: null })
    for (let i = 0; i < 4; i++) S.rect(cx0 + i * 32, 454, 20, 20, { fill: '#23364F', stroke: null })
    for (let i = 0; i < 2; i++) S.rect(cx0 - 58 + i * 18, 546, 14, 16, { fill: '#23364F', stroke: null })
    for (let i = 0; i < 2; i++) S.rect(cx0 + 156 + i * 16, 534, 12, 16, { fill: '#23364F', stroke: null })
    S.rect(cx0 + 52, 530, 14, 22, { fill: PAL.pixel.gold, stroke: null, alpha: 0.7 })
    S.rect(cx0 + 20, 520, 10, 16, { fill: PAL.pixel.gold, stroke: null, alpha: 0.45 })
    S.rect(cx0 + 86, 520, 10, 16, { fill: PAL.pixel.gold, stroke: null, alpha: 0.45 })
    S.rect(cx0 - 20, 560, 12, 18, { fill: PAL.pixel.gold, stroke: null, alpha: 0.5 })
    S.rect(cx0 + 132, 600, 12, 18, { fill: PAL.pixel.gold, stroke: null, alpha: 0.45 })
    S.rect(cx0 + 40, 636, 40, 34, { fill: '#152338', stroke: null })
    S.poly([[cx0 + 46, 420], [cx0 + 60, 380], [cx0 + 74, 420]], { fill: PAL.pixel.danger, stroke: null })
    S.poly([[cx0 - 46, 500], [cx0 - 30, 468], [cx0 - 14, 500]], { fill: PAL.pixel.danger, stroke: null })
    // 像素树
    for (const [tx, ty, s] of [[180, 840, 1], [620, 848, 0.7], [1120, 840, 0.9], [1760, 830, 1.1], [1500, 848, 0.6]]) {
      S.rect(tx - 8, ty - 60 * s, 16, 60 * s, { fill: '#6B4E2E', stroke: null })
      S.rect(tx - 34 * s, ty - 96 * s, 68 * s, 40 * s, { fill: '#3E5736', stroke: null })
      S.rect(tx - 22 * s, ty - 116 * s, 44 * s, 24 * s, { fill: '#4C6840', stroke: null })
      S.rect(tx - 14 * s, ty - 128 * s, 28 * s, 16 * s, { fill: '#6B8E5A', stroke: null })
      S.rect(tx - 28 * s, ty - 108 * s, 16 * s, 10 * s, { fill: '#8FAE76', stroke: null })
    }
    // 悬浮岛
    for (const [ix, iy] of [[420, 500], [1240, 430]]) {
      S.rect(ix, iy, 120, 16, { fill: '#7A8B9C', stroke: null })
      S.rect(ix + 8, iy, 104, 6, { fill: '#9AA8B8', stroke: null })
      S.poly([[ix + 8, iy + 16], [ix + 56, iy + 56], [ix + 104, iy + 16]], { fill: '#566573', stroke: null })
      S.rect(ix + 44, iy - 24, 24, 24, { fill: '#6B8E5A', stroke: null })
      S.rect(ix + 50, iy - 32, 12, 8, { fill: '#8FAE76', stroke: null })
    }
    // 远处的像素云：阶梯状云团
    for (const [cx, cy] of [[260, 208], [1020, 318]]) {
      S.rect(cx + 16, cy - 32, 56, 16, { fill: '#4A4466', stroke: null })
      S.rect(cx, cy - 16, 104, 16, { fill: '#4A4466', stroke: null })
      S.rect(cx + 8, cy, 120, 16, { fill: '#3E3A55', stroke: null })
      S.rect(cx + 28, cy - 28, 36, 8, { fill: '#5C5578', stroke: null })
      S.rect(cx + 16, cy + 16, 104, 8, { fill: '#322F47', stroke: null })
    }
  }
}

function platform(S, b, opt = {}) {
  const P = PAL[S.style]
  if (S.style === 'ink') {
    const fade = Math.min(Math.max(b.h, 60), 160)
    // 墨块本体：靠近上沿浓，往下渐渐化开
    S.rect(b.x, b.y, b.w, fade, { fill: 'rgba(58,46,34,0)', grad: [b.y, b.y + fade, 'rgba(58,46,34,.74)'], alpha: 1, stroke: null, r: 2 })
    // 上沿实笔
    S.rect(b.x, b.y, b.w, 5, { fill: P.deep, alpha: 0.72, stroke: null, r: 2 })
    S.rect(b.x + 3, b.y + 5, b.w - 6, 3, { fill: P.mist, alpha: 0.32, stroke: null })
    // 飞白
    for (let i = 0; i < Math.floor(b.w / 130); i++) {
      const x = b.x + 26 + seeded(b.x + i * 17) * (b.w - 70)
      S.line(x, b.y + 16, x + 26 + seeded(i) * 30, b.y + 17, { stroke: P.bg, lw: 1, alpha: 0.28 })
    }
    // 边缘苔点
    for (let i = 0; i < Math.floor(b.w / 110); i++) {
      const x = b.x + 30 + seeded(b.x + i * 31) * (b.w - 50)
      S.circle(x, b.y - 2, 2.5, { fill: P.seal, alpha: 0.45, stroke: null })
    }
  } else if (S.style === 'cartoon') {
    S.rect(b.x, b.y, b.w, b.h, { fill: opt.plate ? P.sun : P.sky, stroke: P.line, r: 12 })
    S.rect(b.x + 8, b.y + 6, b.w - 16, 8, { fill: P.bg, alpha: 0.55, stroke: null, r: 4 })
    for (let i = 0; i < Math.floor(b.w / 120); i++) {
      const x = b.x + 30 + seeded(b.x + i * 13) * (b.w - 60)
      S.line(x, b.y, x - 4, b.y - 10, { stroke: P.green || P.line, lw: 3, alpha: 0.6 })
      S.line(x + 4, b.y, x + 8, b.y - 8, { stroke: P.green || P.line, lw: 3, alpha: 0.45 })
    }
  } else {
    S.rect(b.x, b.y, b.w, b.h, { fill: '#E8D8B0', stroke: '#F4ECD8' })
    S.rect(b.x, b.y + 24, b.w, b.h - 24, { fill: '#C9B890', stroke: null })
    S.rect(b.x, b.y, b.w, 8, { fill: '#F4ECD8', stroke: null })
    // 砖缝
    for (let x = b.x + 32; x < b.x + b.w - 8; x += 64) {
      S.rect(x, b.y + 32, 8, b.h - 32, { fill: '#8C8C7A', stroke: null })
    }
    for (let y = b.y + 56; y < b.y + b.h; y += 48) {
      S.rect(b.x + 8, y, b.w - 16, 8, { fill: '#8C8C7A', stroke: null })
    }
  }
}

function water(S, b, t) {
  const P = PAL[S.style]
  if (S.style === 'ink') {
    S.rect(b.x, b.y, b.w, b.h, { fill: 'rgba(58,46,34,.30)', grad: [b.y, b.y + b.h, 'rgba(58,46,34,.66)'], alpha: 1, stroke: null, soft: 0 })
    // 水面：两道浓淡不同的墨线
    S.line(b.x, b.y + 2, b.x + b.w, b.y + 2, { stroke: P.deep, lw: 4, alpha: 0.8 })
    S.line(b.x, b.y + 6, b.x + b.w, b.y + 6, { stroke: P.grey, lw: 1, alpha: 0.5 })
    for (let i = 0; i < 4; i++) {
      const y = b.y + 26 + i * 22
      const dx = Math.sin(t * 1.1 + i * 1.7) * 20
      const w = b.w * (0.6 - i * 0.1)
      S.line(b.x + b.w * 0.2 + dx, y, b.x + b.w * 0.2 + w + dx, y, { stroke: P.mist, lw: i === 0 ? 3 : 2, alpha: 0.5 - i * 0.09 })
    }
    // 岸边的水痕
    S.circle(b.x + 24, b.y + 4, 7, { fill: P.bg, alpha: 0.22, stroke: null })
    S.circle(b.x + b.w - 30, b.y + 5, 5, { fill: P.bg, alpha: 0.18, stroke: null })
  } else if (S.style === 'cartoon') {
    S.rect(b.x, b.y, b.w, b.h, { fill: P.sky, stroke: P.line, r: 10 })
    S.rect(b.x + 8, b.y + 8, b.w - 16, b.h - 16, { fill: P.sky, alpha: 0.6, stroke: null })
    for (let i = 0; i < Math.floor(b.w / 110); i++) {
      const x = b.x + 36 + i * 110
      const dy = Math.sin(t * 2 + i) * 6
      S.line(x, b.y + 26 + dy, x + 50, b.y + 26 + dy, { stroke: P.bg, lw: 4 })
      S.circle(x + 60, b.y + 40 + dy, 5, { fill: P.bg, stroke: null, alpha: 0.7 })
    }
  } else {
    S.rect(b.x, b.y, b.w, b.h, { fill: '#3E4E66', stroke: null })
    S.rect(b.x, b.y, b.w, 8, { fill: '#7A8B9C', stroke: null })
    for (let i = 0; i < Math.floor(b.w / 64); i++) {
      const x = b.x + 16 + i * 64 + ((t * 36) % 64)
      if (x + 32 < b.x + b.w) S.rect(x, b.y + 24, 32, 8, { fill: '#E8D8B0', alpha: 0.55, stroke: null })
    }
    for (let i = 0; i < Math.floor(b.w / 96); i++) {
      const x = b.x + 40 + i * 96 - ((t * 20) % 96)
      if (x > b.x + 8 && x + 24 < b.x + b.w) S.rect(x, b.y + 48, 24, 8, { fill: '#566573', stroke: null })
    }
  }
}

function spikes(S, b, t) {
  const P = PAL[S.style]
  const n = Math.floor(b.w / 26)
  for (let i = 0; i < n; i++) {
    const x = b.x + i * 26
    const wobble = S.style === 'pixel' ? 0 : Math.sin(t * 3 + i) * 2
    const tip = [x + 13, b.y - 14 + wobble]
    if (S.style === 'ink') {
      S.poly([[x, b.y + b.h], tip, [x + 26, b.y + b.h]], { fill: P.deep, alpha: 0.85, stroke: P.deep, lw: 2 })
      S.circle(x + 13, b.y - 12, 4, { fill: P.seal, stroke: null })
    } else if (S.style === 'cartoon') {
      S.poly([[x, b.y + b.h], tip, [x + 26, b.y + b.h]], { fill: P.bg, stroke: P.line, lw: 4 })
      S.poly([[x + 6, b.y + b.h - 2], [x + 13, b.y - 2], [x + 20, b.y + b.h - 2]], { fill: null, stroke: P.pink, lw: 2 })
    } else {
      // 像素尖刺：4px 阶梯，亮面 + 暗面，读起来更利
      const yTop = b.y - 12
      S.rect(x + 8, yTop, 8, 4, { fill: '#F4ECD8', stroke: null })
      S.rect(x + 4, yTop + 4, 16, 4, { fill: P.danger, stroke: null })
      S.rect(x, yTop + 8, 24, 4, { fill: P.danger, stroke: null })
      S.rect(x, yTop + 12, 24, 4, { fill: '#A83F32', stroke: null })
    }
  }
}

function drawMovers(S, scene) {
  const P = PAL[S.style]
  const rope = P.rope || P.brown || P.line || P.deep
  for (const mv of scene.movers || []) {
    const b = mv.block
    S.dash(true)
    if (mv.axis === 'y') {
      S.line(b.x + b.w / 2, b.y - 4, b.x + b.w / 2, b.y - 190, { stroke: rope, lw: 3, alpha: 0.65 })
      S.circle(b.x + b.w / 2, b.y - 190, 5, { fill: rope, stroke: null, alpha: 0.75 })
    } else {
      const ax = b.x + 24
      const bx = b.x + b.w - 24
      const ay = b.y - 150
      S.line(ax, b.y - 4, ax, ay, { stroke: rope, lw: 3, alpha: 0.55 })
      S.line(bx, b.y - 4, bx, ay, { stroke: rope, lw: 3, alpha: 0.55 })
      S.line(ax, ay, bx, ay, { stroke: rope, lw: 4, alpha: 0.55 })
      S.circle(ax, ay, 4, { fill: rope, stroke: null })
      S.circle(bx, ay, 4, { fill: rope, stroke: null })
    }
    S.dash(false)
    platform(S, b, { plate: true })
  }
}

function drawTerrain(S, scene, t) {
  const m = scene.mech
  for (const b of scene.level.terrainBlocks) {
    if (b.type === 'solid') {
      if (b.w < 40 && b.label && b.label.includes('挡杆')) post(S, b)
      else if (b.label && b.label.includes('壁')) S.rect(b.x, b.y, b.w, b.h, { fill: PAL[S.style].ink || '#3A2A22', stroke: null, r: 2 })
      else platform(S, b)
    } else if (b.type === 'water') water(S, b, t)
    else if (b.type === 'spike') {
      S.rect(b.x, b.y + 16, b.w, 4, { fill: null, stroke: PAL[S.style].deep || PAL[S.style].line, lw: 2 })
      spikes(S, b, t)
    } else if (b.type === 'inkpot') {
      // 缸底由机关绘制整只墨缸
    } else if (b.type === 'ghost') {
      // 虚影桥：只给影二走的淡影
      S.rect(b.x, b.y, b.w, 16, { fill: PAL[S.style].ink || PAL[S.style].sky, alpha: 0.35, stroke: null, r: 0 })
      S.dash(true)
      S.line(b.x, b.y, b.x + b.w, b.y, { stroke: PAL[S.style].seal || PAL[S.style].line, lw: 2 })
      S.dash(false)
    } else if (b.type === 'oneway') {
      // 通用单向木板：可以从下方穿过，只踩上表面
      platform(S, b, { plate: true })
      S.dash(true)
      S.line(b.x + 6, b.y + b.h + 4, b.x + b.w - 6, b.y + b.h + 4, { stroke: PAL[S.style].seal || PAL[S.style].line, lw: 2, alpha: 0.35 })
      S.dash(false)
    } else if (b.type === 'float') {
      const revealedReal = m.confirmed && m.confirmed.has(b)
      const revealedFake = m.revealedFake && m.revealedFake.has(b)
      if (!b.real && revealedFake) {
        // 虚影假台：报位后显形
        S.rect(b.x, b.y, b.w, b.h, { fill: PAL[S.style].ink || PAL[S.style].sky, alpha: 0.14, stroke: PAL[S.style].seal || PAL[S.style].line, lw: 2, r: 8 })
        catFace(S, b.x + b.w / 2, b.y + 4, 18)
      } else {
        platform(S, b)
        if (revealedReal) {
          S.text('✓', b.x + b.w / 2, b.y - 10, 34, { fill: PAL[S.style].seal || PAL[S.style].green, align: 'center', weight: 'bold' })
        }
      }
    }
  }
  // 墨缸的壁
  for (const b of scene.level.terrainBlocks) {
    if (b.label && b.label.includes('墨缸')) potWalls(S, b)
  }
}

function post(S, b) {
  const P = PAL[S.style]
  S.rect(b.x, b.y, b.w, b.h, { fill: P.brown || P.ink, stroke: P.line || P.deep, r: 4 })
  S.circle(b.x + b.w / 2, b.y, 10, { fill: P.seal || P.sun, stroke: P.line || P.deep })
}

function potWalls(S, b) {
  const P = PAL[S.style]
  S.rect(b.x, b.y, b.w, b.h, { fill: P.brown || P.ink, stroke: P.line || P.deep, r: 3 })
}

function catFace(S, x, y, r) {
  const P = PAL[S.style]
  S.circle(x, y, r, { fill: P.bg, stroke: P.line || P.deep, lw: 3 })
  S.poly([[x - r, y - 2], [x - r + 4, y - r - 2], [x - r + 10, y - 8]], { fill: P.bg, stroke: P.line || P.deep, lw: 3 })
  S.poly([[x + r, y - 2], [x + r - 4, y - r - 2], [x + r - 10, y - 8]], { fill: P.line || P.deep, stroke: P.line || P.deep, lw: 3 })
  S.circle(x - 7, y - 2, 2.4, { fill: P.line || P.deep, stroke: null })
  S.circle(x + 7, y - 2, 2.4, { fill: P.line || P.deep, stroke: null })
  S.line(x - 4, y + 5, x + 4, y + 8, { stroke: P.line || P.deep, lw: 2 })
}

let grainCanvas = null
function paperOverlay(ctx, style) {
  if (typeof document === 'undefined') return
  if (!grainCanvas) {
    grainCanvas = document.createElement('canvas')
    grainCanvas.width = 220
    grainCanvas.height = 220
    const g = grainCanvas.getContext('2d')
    const img = g.createImageData(220, 220)
    const d = img.data
    for (let i = 0; i < d.length; i += 4) {
      const v = 120 + Math.random() * 110
      d[i] = v
      d[i + 1] = v
      d[i + 2] = v
      d[i + 3] = style === 'ink' ? 14 : 10
    }
    g.putImageData(img, 0, 0)
  }
  ctx.save()
  const pat = ctx.createPattern(grainCanvas, 'repeat')
  if (pat) {
    ctx.globalAlpha = style === 'ink' ? 0.38 : 0.32
    ctx.globalCompositeOperation = 'multiply'
    ctx.fillStyle = pat
    ctx.fillRect(0, 0, VIEW_W, VIEW_H)
  }
  ctx.restore()
  // 暗角
  const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.35, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95)
  g.addColorStop(0, 'rgba(40,28,16,0)')
  g.addColorStop(1, style === 'ink' ? 'rgba(40,28,16,0.22)' : 'rgba(40,28,16,0.14)')
  ctx.save()
  ctx.fillStyle = g
  ctx.fillRect(0, 0, VIEW_W, VIEW_H)
  ctx.restore()
}

function drawCliffs(S, scene) {
  const P = PAL[S.style]
  for (const d of scene.level.decor || []) {
    if (d.type !== 'cliff') continue
    if (S.style === 'ink') {
      S.rect(d.x, d.y, d.w, d.h, { fill: 'rgba(58,46,34,0)', grad: [d.y, d.y + 220, 'rgba(58,46,34,.20)'], alpha: 1, stroke: null })
      for (let i = 0; i < Math.floor(d.w / 200); i++) {
        S.line(d.x + 60 + i * 180, d.y + 10, d.x + 48 + i * 180, d.y + 200, { stroke: P.grey, lw: 2, alpha: 0.07 })
      }
    } else if (S.style === 'cartoon') {
      S.rect(d.x, d.y, d.w, d.h, { fill: P.pink, alpha: 0.35, stroke: null, r: 10 })
    } else {
      S.rect(d.x, d.y, d.w, d.h, { fill: '#23364F', stroke: null })
      for (let i = 0; i < Math.floor(d.w / 64); i++) {
        S.rect(d.x + 8 + i * 64, d.y + 8, 48, 8, { fill: '#2A3D57', stroke: null })
      }
    }
  }
}

export function drawScene(ctx, scene, t) {
  const sh = sceneShake(scene)
  ctx.save()
  ctx.translate(sh.x, sh.y)
  const S = makeBrush(ctx, scene.style)
  S.begin()
  // 背景固定在屏幕空间，世界层（地形 / 机关 / 装饰 / 终点）跟随相机横移
  drawBackdrop(S, scene, t)
  S.setCamera(scene.camRenderX || 0)
  drawCliffs(S, scene)
  drawTerrain(S, scene, t)
  drawMovers(S, scene)
  drawMechanism(S, scene, t)
  drawDecor(S, scene, t)
  drawGoal(S, scene, t)
  if (S.finish) S.finish()
  S.end()
  if (scene.style !== 'pixel') paperOverlay(ctx, scene.style)
  ctx.restore()
  return S
}

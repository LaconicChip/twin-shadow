// 三画风粒子。同屏上限 60 个（规格 9.9）。
import { STYLES } from './constants.js'

const MAX = 60

export function createParticles() {
  return { list: [], style: 'ink', cap: MAX }
}

const SHAKE = { ink: { amp: 6, dur: 0.2 }, cartoon: { amp: 8, dur: 0.2 }, pixel: { amp: 8, dur: 0.24 } }

function rand(a, b) {
  return a + Math.random() * (b - a)
}

// type ∈ trail, splash, shake, ripple, ink, sparkle
export function emitParticles(p, type, x, y, style = p.style, opts = {}) {
  if (!STYLES.includes(style)) style = 'ink'
  const make = (life, size, vx, vy, kind) => ({ x, y, vx, vy, life, max: life, size, kind, style })
  const add = (pt) => {
    if (p.list.length >= p.cap) p.list.shift()
    p.list.push(pt)
  }
  switch (type) {
    case 'trail': {
      const n = 2 + Math.floor(Math.random() * 3)
      for (let i = 0; i < n; i++) {
        const s = style === 'cartoon' ? rand(8, 12) : rand(4, 12)
        add(make(rand(0.3, 0.6), s, -(opts.vx || 0) * 0.1 + rand(-20, 20), rand(-20, 20) - (opts.vy || 0) * 0.05, style === 'pixel' ? 'square' : style === 'cartoon' ? 'dot' : 'ink'))
      }
      break
    }
    case 'splash': {
      const s = style === 'pixel'
        ? [16, 32, 48].map((sz, i) => ({ life: 0.2, max: 0.2, size: sz, kind: 'ring', x, y, vx: 0, vy: 0, delay: i * 0.2, style }))
        : [{ life: style === 'ink' ? 0.7 : 0.5, max: style === 'ink' ? 0.7 : 0.5, size: style === 'ink' ? 80 : 60, kind: 'ring', x, y, vx: 0, vy: 0, delay: 0, style }]
      for (const pt of s) add(pt)
      for (let i = 0; i < 6; i++) add(make(rand(0.3, 0.5), rand(4, 9), rand(-160, 160), rand(-320, -80), style === 'pixel' ? 'square' : 'ink'))
      break
    }
    case 'shake': {
      const cfg = SHAKE[style]
      add({ x: 0, y: 0, vx: 0, vy: 0, life: cfg.dur, max: cfg.dur, size: cfg.amp, kind: 'shake', style })
      break
    }
    case 'ripple':
      add({ x, y, vx: 0, vy: 0, life: 0.5, max: 0.5, size: 40, kind: 'ring', style })
      break
    case 'ink': {
      for (let i = 0; i < 10; i++) add(make(rand(0.4, 0.7), rand(5, 11), rand(-260, 260), rand(-360, 40), style === 'pixel' ? 'square' : 'ink'))
      break
    }
    case 'sparkle': {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        add(make(0.5, rand(4, 8), Math.cos(a) * 140, Math.sin(a) * 140, style === 'pixel' ? 'square' : style === 'cartoon' ? 'dot' : 'ink'))
      }
      break
    }
    default:
      break
  }
  return p
}

export function updateParticles(p, dt) {
  for (const pt of p.list) {
    pt.life -= dt
    if (pt.delay > 0) continue
    pt.x += pt.vx * dt
    pt.y += pt.vy * dt
    pt.vy += 900 * dt
  }
  p.list = p.list.filter((pt) => pt.life > 0)
  return p
}

export function shakeOffset(p) {
  let amp = 0
  let dur = 0
  let max = 0
  for (const pt of p.list) {
    if (pt.kind === 'shake' && pt.life > 0) {
      amp = Math.max(amp, pt.size)
      dur = Math.max(dur, pt.life)
      max = Math.max(max, pt.max)
    }
  }
  if (amp === 0) return { x: 0, y: 0 }
  const k = Math.pow(dur / max, 2)
  let x = rand(-amp, amp) * k
  let y = rand(-amp, amp) * k
  // 像素关按 4px 网格跳变
  if (p.style === 'pixel') {
    x = Math.round(x / 4) * 4
    y = Math.round(y / 4) * 4
  }
  return { x, y }
}

export function drawParticles(ctx, p, style) {
  for (const pt of p.list) {
    if (pt.delay > 0 || pt.life <= 0 || pt.kind === 'shake') continue
    const k = pt.life / pt.max
    ctx.save()
    if (pt.kind === 'ring') {
      ctx.globalAlpha = k * (pt.style === 'ink' ? 0.5 : 0.7)
      ctx.strokeStyle = pt.style === 'cartoon' ? '#8FC7D6' : pt.style === 'pixel' ? '#E8D8B0' : '#6E6A61'
      ctx.lineWidth = pt.style === 'cartoon' ? 4 : 2
      const r = pt.size * (1 - k)
      ctx.beginPath()
      ctx.arc(pt.x, pt.y, Math.max(1, r), 0, Math.PI * 2)
      ctx.stroke()
    } else if (pt.kind === 'square') {
      ctx.globalAlpha = k
      ctx.fillStyle = '#E8D8B0'
      const s = pt.size - (pt.size % 4) || 4
      ctx.fillRect(Math.round((pt.x - s / 2) / 4) * 4, Math.round((pt.y - s / 2) / 4) * 4, s, s)
    } else if (pt.kind === 'dot') {
      ctx.globalAlpha = k
      ctx.fillStyle = '#F2A6A6'
      ctx.beginPath()
      ctx.arc(pt.x, pt.y, pt.size / 2, 0, Math.PI * 2)
      ctx.fill()
    } else {
      ctx.globalAlpha = k * 0.7
      ctx.fillStyle = '#1A1918'
      ctx.beginPath()
      ctx.ellipse(pt.x, pt.y, pt.size * 0.7, pt.size * 0.45, 0, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }
}

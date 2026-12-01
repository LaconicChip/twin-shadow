// Web Audio 合成。零音频文件：底噪、换场音、机关音、梗语气词全部现场合成（规格 12.2）。
// 浏览器要求用户交互后才能出声，所以 AudioContext 在第一次交互时才创建。

const LEVELS = { bg: 0.063, trigger: 0.25, accent: 0.5 } // -24dB / -12dB / -6dB（相对满刻度）

let ctx = null
let master = null
let bgm = null
let muted = false

export function isAudioReady() {
  return !!ctx
}

export function initAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume()
    return ctx
  }
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext
  if (!AC) return null
  ctx = new AC()
  master = ctx.createGain()
  master.gain.value = muted ? 0 : 1
  master.connect(ctx.destination)
  return ctx
}

export function setMuted(v) {
  muted = !!v
  if (master) master.gain.value = muted ? 0 : 1
}

function gainFor(level) {
  return LEVELS[level] ?? LEVELS.trigger
}

function env(node, t, attack, decay, peak) {
  node.gain.setValueAtTime(0.0001, t)
  node.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack)
  node.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay)
}

function tone({ type = 'sine', freq = 440, to = null, dur = 0.2, at = 0, level = 'trigger', attack = 0.005, detune = 0 }) {
  if (!ctx || muted) return
  const t = ctx.currentTime + at
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t)
  if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur)
  if (detune) osc.detune.value = detune
  env(g, t, attack, dur, gainFor(level))
  osc.connect(g).connect(master)
  osc.start(t)
  osc.stop(t + attack + dur + 0.05)
}

function noise({ dur = 0.2, at = 0, level = 'trigger', hp = 0, lp = 8000 }) {
  if (!ctx || muted) return
  const t = ctx.currentTime + at
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur))
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len)
  const src = ctx.createBufferSource()
  src.buffer = buf
  const f1 = ctx.createBiquadFilter()
  f1.type = 'highpass'
  f1.frequency.value = hp
  const f2 = ctx.createBiquadFilter()
  f2.type = 'lowpass'
  f2.frequency.value = lp
  const g = ctx.createGain()
  g.gain.value = gainFor(level)
  src.connect(f1).connect(f2).connect(g).connect(master)
  src.start(t)
}

// 通用机关音
const SOUNDS = {
  jump: () => tone({ type: 'triangle', freq: 300, to: 620, dur: 0.12 }),
  beat: () => { tone({ type: 'triangle', freq: 660, to: 990, dur: 0.16, level: 'accent' }); noise({ dur: 0.05, hp: 2000, lp: 7000, level: 'accent' }) },
  land: () => noise({ dur: 0.08, hp: 200, lp: 1200 }),
  step: () => noise({ dur: 0.04, hp: 800, lp: 4000, level: 'bg' }),
  press: () => { tone({ type: 'square', freq: 180, dur: 0.08 }); tone({ type: 'square', freq: 240, dur: 0.08, at: 0.08 }) },
  release: () => tone({ type: 'square', freq: 240, to: 140, dur: 0.1 }),
  door: () => { noise({ dur: 0.5, hp: 80, lp: 900 }); tone({ type: 'sawtooth', freq: 90, to: 60, dur: 0.5 }) },
  clap: () => { for (let i = 0; i < 2; i++) noise({ dur: 0.06, at: i * 0.11, hp: 1200, lp: 6000, level: 'accent' }) },
  cheer: () => { [523, 659, 784, 1046].forEach((f, i) => tone({ type: 'triangle', freq: f, dur: 0.25, at: i * 0.09, level: 'accent' })) },
  splash: () => noise({ dur: 0.45, hp: 100, lp: 1800 }),
  bonk: () => { tone({ type: 'square', freq: 160, to: 70, dur: 0.18 }); noise({ dur: 0.08, hp: 300 }) },
  spring: () => tone({ type: 'sine', freq: 200, to: 900, dur: 0.28 }),
  merge: () => tone({ type: 'triangle', freq: 220, to: 440, dur: 0.2 }),
  split: () => tone({ type: 'triangle', freq: 440, to: 200, dur: 0.2 }),
  portal: () => { tone({ type: 'sine', freq: 400, to: 1600, dur: 0.35 }); tone({ type: 'sine', freq: 600, to: 2000, dur: 0.3, at: 0.05 }) },
  teleport: () => { noise({ dur: 0.3, hp: 1500, lp: 8000 }); tone({ type: 'sine', freq: 900, to: 300, dur: 0.3 }) },
  switchChar: () => { tone({ type: 'triangle', freq: 660, dur: 0.08 }); tone({ type: 'triangle', freq: 880, dur: 0.08, at: 0.07 }) },
  push: () => noise({ dur: 0.1, hp: 100, lp: 700, level: 'bg' }),
  pickup: () => tone({ type: 'sine', freq: 880, to: 1320, dur: 0.1 }),
  throw: () => noise({ dur: 0.15, hp: 600, lp: 5000 }),
  goal: () => { [392, 523, 659, 784, 1046].forEach((f, i) => tone({ type: 'triangle', freq: f, dur: 0.3, at: i * 0.1, level: 'accent' })) },
  offbeat: () => { tone({ type: 'sawtooth', freq: 200, to: 150, dur: 0.15 }); tone({ type: 'sawtooth', freq: 190, to: 140, dur: 0.15, at: 0.16 }) },
  lamp: () => { tone({ type: 'square', freq: 120, to: 60, dur: 0.2 }); noise({ dur: 0.1, hp: 400 }) },
  shake: () => noise({ dur: 0.4, hp: 40, lp: 500 }),
  reveal: () => tone({ type: 'sine', freq: 1200, dur: 0.12 }),
  drop: () => { tone({ type: 'sine', freq: 700, to: 1400, dur: 0.12 }); noise({ dur: 0.12, hp: 400, lp: 3000 }) },
  bump: () => tone({ type: 'sine', freq: 80, to: 40, dur: 0.25, level: 'accent' }),
  stack: () => { tone({ type: 'triangle', freq: 440, dur: 0.1 }); tone({ type: 'triangle', freq: 660, dur: 0.12, at: 0.11 }) },
  pull: () => tone({ type: 'triangle', freq: 300, to: 700, dur: 0.3 }),
  block: () => tone({ type: 'square', freq: 110, dur: 0.1, level: 'bg' }),
}

// 梗语气词：每个梗一个自制拟声动机（不搬运任何他人配音）。
const MOTIFS = {
  '咕咕嘎嘎': () => { [520, 430, 350, 610, 520, 430].forEach((f, i) => tone({ type: 'sawtooth', freq: f, to: f * 0.82, dur: 0.1, at: i * 0.11 })) },
  '牛来': () => { tone({ type: 'sawtooth', freq: 140, to: 95, dur: 0.55, attack: 0.06 }); tone({ type: 'sawtooth', freq: 141, to: 96, dur: 0.55, attack: 0.06, detune: 8 }) },
  '当个事儿办': () => { [330, 392, 294].forEach((f, i) => tone({ type: 'triangle', freq: f, dur: 0.14, at: i * 0.16 })) },
  '科目三': () => { [0, 0.18, 0.27, 0.45, 0.54, 0.63].forEach((at, i) => noise({ dur: 0.05, at, hp: i % 2 ? 900 : 300, lp: i % 2 ? 5000 : 1500 })) },
  '狗熊哆嗦毛': () => { for (let i = 0; i < 8; i++) tone({ type: 'square', freq: i % 2 ? 190 : 230, dur: 0.05, at: i * 0.055, level: 'bg' }) },
  '爱你老己': () => { tone({ type: 'sine', freq: 392, dur: 0.3 }); tone({ type: 'sine', freq: 523, dur: 0.4, at: 0.28 }) },
  '疯狂的鸽子': () => { [660, 550, 660, 550, 880].forEach((f, i) => tone({ type: 'square', freq: f, dur: 0.09, at: i * 0.12, level: 'bg' })) },
  '功夫小猫': () => { noise({ dur: 0.08, hp: 2000, lp: 9000 }); noise({ dur: 0.08, at: 0.12, hp: 2000, lp: 9000 }); tone({ type: 'triangle', freq: 200, to: 900, dur: 0.25, at: 0.22 }) },
  '胡萝卜纸巾猫': () => { tone({ type: 'sine', freq: 1046, to: 1318, dur: 0.12 }); tone({ type: 'sine', freq: 1318, to: 1568, dur: 0.16, at: 0.13 }) },
  '我要验牌': () => { [392, 440, 370].forEach((f, i) => tone({ type: 'triangle', freq: f, dur: 0.18, at: i * 0.2 })) },
  '雪山救狐狸': () => { tone({ type: 'sine', freq: 880, to: 440, dur: 0.25 }); tone({ type: 'sine', freq: 330, to: 220, dur: 0.35, at: 0.26 }) },
  '助我破鼎': () => { [220, 330, 440, 660].forEach((f, i) => tone({ type: 'sawtooth', freq: f, dur: 0.12, at: i * 0.1, level: 'bg' })) },
  '夯爆了': () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone({ type: 'square', freq: f, dur: 0.12, at: i * 0.07, level: 'accent' })) },
  '哭哭马': () => { tone({ type: 'sine', freq: 500, to: 380, dur: 0.25 }); tone({ type: 'sine', freq: 470, to: 350, dur: 0.3, at: 0.28 }) },
  '沈腾鼓掌': () => { [0, 0.5, 1.0].forEach((at) => noise({ dur: 0.05, at, hp: 1000, lp: 5000, level: 'accent' })) },
}

const SWITCH = {
  ink: () => noise({ dur: 0.12, hp: 800, lp: 3000, level: 'accent' }),
  cartoon: () => tone({ type: 'sine', freq: 520, to: 380, dur: 0.18, level: 'accent' }),
  pixel: () => tone({ type: 'square', freq: 880, to: 1760, dur: 0.12, level: 'accent' }),
}

// 连续失败 3 次后换变调版本
let failStreak = 0
export function noteFail() {
  failStreak++
}
export function resetFailStreak() {
  failStreak = 0
}

export function playSound(id, level) {
  if (!ctx) return
  if (MOTIFS[id]) {
    MOTIFS[id]()
    return
  }
  const fn = SOUNDS[id]
  if (!fn) return
  if (level === 'trigger' && failStreak >= 3 && (id === 'splash' || id === 'bonk')) {
    // 变调失败音
    tone({ type: 'sawtooth', freq: 160, to: 90, dur: 0.4 })
    return
  }
  fn()
}

export function playMotif(name) {
  if (ctx && MOTIFS[name]) MOTIFS[name]()
}

// ---------- 底噪 BGM ----------
const PENTA = [220, 246.9, 293.7, 329.6, 392, 440, 493.9, 587.3, 659.3]

function pluck(freq, at, dur = 1.4) {
  tone({ type: 'triangle', freq, dur, at, level: 'bg', attack: 0.004 })
  tone({ type: 'sine', freq: freq * 2, dur: dur * 0.6, at, level: 'bg', attack: 0.004 })
}
function flute(freq, at, dur) {
  tone({ type: 'sine', freq, dur, at, level: 'bg', attack: 0.18 })
  tone({ type: 'sine', freq: freq * 1.005, dur, at, level: 'bg', attack: 0.18 })
}
function drum(at, strong) {
  tone({ type: 'sine', freq: strong ? 120 : 90, to: 45, dur: 0.22, at, level: 'trigger', attack: 0.003 })
  if (strong) noise({ dur: 0.05, at, hp: 2500, lp: 8000, level: 'trigger' })
}

export function switchStyleBGM(style) {
  if (!ctx) return
  stopBGM()
  let timer = null
  let alive = true
  const tick = () => {
    if (!alive) return
    if (!muted) {
      if (style === 'final') {
        // 120 BPM 鼓点，四拍一小节
        for (let i = 0; i < 4; i++) drum(i * 0.5, i === 0)
        flute(440, 0.1, 1.6)
        pluck(PENTA[Math.floor(Math.random() * 5)], 0.75, 0.8)
      } else {
        const n = 3 + Math.floor(Math.random() * 3)
        for (let i = 0; i < n; i++) pluck(PENTA[Math.floor(Math.random() * PENTA.length)], i * 0.9 + Math.random() * 0.2)
        if (Math.random() < 0.6) flute(PENTA[3 + Math.floor(Math.random() * 4)], 0.5, 2.6)
      }
    }
    timer = setTimeout(tick, style === 'final' ? 2000 : 3200)
  }
  tick()
  bgm = { stop: () => { alive = false; clearTimeout(timer) } }
  if (SWITCH[style]) SWITCH[style]()
}

export function stopBGM() {
  if (bgm) bgm.stop()
  bgm = null
}

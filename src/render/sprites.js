// 像素角色渲染层：豆包 / 奶娃 / 牛来。
// 在 56×50 的离屏画布上以 1 像素为最小单位作画，再用最近邻放大 3 倍贴到主画布，
// 因此任何缩放下都是硬边像素，不会糊。造型参考用户提供的三张素材图。

const U = 3
const SW = 62
const SH = 58
const FX = 31
const FY = 54

export const CHARS = ['doubao', 'naiwa', 'niulai']

export const CHAR_META = {
  doubao: { name: '豆包', latin: 'DOUBAO', accent: '#B23A2C', tag: '围巾女孩', desc: '步子稳，落地轻' },
  naiwa: { name: '奶娃', latin: 'NAIWA', accent: '#D9A63B', tag: '黄色团子', desc: '圆滚滚，弹得高' },
  niulai: { name: '牛来', latin: 'NIULAI', accent: '#6B8E5A', tag: '牛角壮汉', desc: '分量足，推得动' },
}

const C = {
  doubao: {
    hair: '#3A2A24', hairHi: '#5C4139', hairDeep: '#241814',
    skin: '#F8DCC9', skinShade: '#EAC1AC', ear: '#F0CBB6',
    eyeWhite: '#FFF9F0', iris: '#4A3328', pupil: '#1E1512', blush: '#EFA9A0', mouth: '#C06D67',
    cloth: '#26221F', clothHi: '#3A3430', clothShade: '#171413',
    scarf: '#B23A2C', scarfDark: '#8C2A1F', scarfHi: '#CC4B3A',
    pants: '#1E1B1A', shoe: '#151312', sole: '#A79E92',
  },
  naiwa: {
    body: '#F0C14A', bodyHi: '#FFDD8C', bodyShade: '#D5A137', bodyDeep: '#9A701F',
    belly: '#F7E9C8', bellyShade: '#E4CFA0',
    pupil: '#1E2A21', eyeWhite: '#CFEBD5', eyeRim: '#8CBF9C', mouth: '#6B5A2E',
    hand: '#6E5E33', handHi: '#8A7742',
  },
  niulai: {
    fur: '#EFBF1E', furHi: '#FFD75A', furShade: '#C9970F', furDeep: '#7C5A08',
    horn: '#C6BEB0', hornDark: '#8E8679', hornHi: '#E4DED2',
    muzzle: '#E8ADA3', muzzleShade: '#D08E86', nostril: '#8E5550',
    hand: '#F2E1C2', hoof: '#E9D7B6', hoofDark: '#7C6538',
    eye: '#241B0C', white: '#FFF6DE',
  },
}

// ---------- 基础像素笔 ----------
function R(g, x, y, w, h, c) {
  g.fillStyle = c
  g.fillRect(Math.round(FX + x), Math.round(FY + y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)))
}
function E(g, cx, cy, rx, ry, c) {
  g.fillStyle = c
  const x0 = Math.floor(FX + cx - rx), x1 = Math.ceil(FX + cx + rx)
  const y0 = Math.floor(FY + cy - ry), y1 = Math.ceil(FY + cy + ry)
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = (x + 0.5 - (FX + cx)) / rx
      const dy = (y + 0.5 - (FY + cy)) / ry
      if (dx * dx + dy * dy <= 1) g.fillRect(x, y, 1, 1)
    }
  }
}
function OE(g, cx, cy, rx, ry, fill, outline) {
  E(g, cx, cy, rx + 1, ry + 1, outline)
  E(g, cx, cy, rx, ry, fill)
}

// ---------- 姿态 ----------
function poseOf(a) {
  const st = a.state
  if (st === 'morph') return 'morph'
  if (st === 'dead') return 'dead'
  if (st === 'swing') return 'swing'
  if (st === 'hang') return 'hang'
  if (st === 'spring') return 'air-up'
  if (st === 'teleport') return 'idle'
  if (a.holdingAnchor) return 'hold'
  if (a.pushing) return 'push'
  if (!a.onGround) return a.vy < 0 ? 'air-up' : 'air-down'
  if (a.crouch) return 'crouch'
  if (a.stackBase) return 'brace'
  if (Math.abs(a.vx) > 16) return 'walk'
  return 'idle'
}

function frameKey(a) {
  const pose = poseOf(a)
  let f = 0
  if (pose === 'walk') f = Math.floor(((a.walkPhase || 0) / (Math.PI * 2)) * 8 + 16) % 8
  else if (pose === 'idle') f = Math.floor((a.animT || 0) * 2.2) % 2
  else if (pose === 'brace') f = Math.floor((a.animT || 0) * 3) % 2
  return { pose, f }
}

// ---------- 豆包：棕发围巾女孩 ----------
function doubao(g, pose, f) {
  const P = C.doubao
  const c = pose === 'crouch' || pose === 'brace'
  const air = pose === 'air-up' || pose === 'air-down'
  const walk = pose === 'walk'
  const ph = (f / 8) * Math.PI * 2
  const sw = walk ? Math.sin(ph) : 0
  const dy = c ? 7 : pose === 'brace' ? 3 : 0
  const bob = walk ? Math.abs(Math.cos(ph)) * 0.9 : 0
  const lift = air ? (pose === 'air-up' ? 5 : 2) : 0

  // 腿（黑裤 + 黑鞋 + 灰鞋底）
  const legY = -11 + dy * 0.45
  const legH = 8 - dy * 0.45
  R(g, -7 - sw * 2.2, legY, 5, legH, P.pants)
  R(g, -7.4 - sw * 2.2, -3, 6, 2.4, P.shoe)
  R(g, -7.4 - sw * 2.2, -1, 6, 1, P.sole)
  if (air) {
    R(g, 1.6, -9 - lift + dy * 0.2, 5, 7, P.pants)
    R(g, 2, -4 - lift, 6, 2.4, P.shoe)
    R(g, 2, -2 - lift, 6, 1, P.sole)
  } else {
    R(g, 2 + sw * 2.2, legY, 5, legH, P.pants)
    R(g, 2.4 + sw * 2.2, -3, 6, 2.4, P.shoe)
    R(g, 2.4 + sw * 2.2, -1, 6, 1, P.sole)
  }

  // 后臂
  R(g, -10 - sw * 1.4, -21 + dy, 3.2, 10, P.clothShade)
  E(g, -8.8 - sw * 1.4, -11.4 + dy, 1.6, 1.7, P.skinShade)

  // 毛衣身体：略呈 A 字
  OE(g, 0, -16.5 + dy, 7, 7, P.cloth, P.clothShade)
  R(g, -7, -21 + dy, 14, 7, P.cloth)
  R(g, -6, -10.6 + dy, 12, 2, P.clothShade)
  R(g, -5.6, -21 + dy, 2, 7, P.clothHi)

  // 红围巾：一圈 + 一条垂下的流苏
  E(g, 0, -22.6 + dy, 7.2, 2.6, P.scarf)
  E(g, -1.4, -23.4 + dy, 5.6, 1.3, P.scarfHi)
  R(g, -5.4, -22.4 + dy, 3.6, 7.2, P.scarfDark)
  R(g, -5.4, -15.4 + dy, 3.6, 1.2, P.scarf)
  for (let i = 0; i < 4; i++) R(g, -5.4 + i, -14.2 + dy, 0.7, 1.6, P.scarfDark)

  // 前臂
  if (pose === 'hang' || pose === 'swing' || pose === 'hold') {
    R(g, -3, -38 + dy, 3.2, 13, P.cloth)
    R(g, 2, -38 + dy, 3.2, 13, P.cloth)
    E(g, -1.4, -38.4 + dy, 1.7, 1.7, P.skin)
    E(g, 3.6, -38.4 + dy, 1.7, 1.7, P.skin)
  } else if (pose === 'push') {
    R(g, 4, -20 + dy, 8, 3.4, P.cloth)
    E(g, 12, -18.4 + dy, 2, 1.9, P.skin)
    E(g, -10, -19 + dy, 1.8, 1.8, P.skinShade)
  } else if (air) {
    R(g, 6, -25 + dy, 3, 9, P.cloth)
    E(g, 7.4, -25.4 + dy, 1.7, 1.7, P.skin)
  } else {
    R(g, 6.6 + sw * 1.4, -21 + dy, 3.2, 10, P.cloth)
    E(g, 8.2 + sw * 1.4, -11.4 + dy, 1.7, 1.7, P.skin)
  }

  // 头：先脸，再头发，保证脸不被吞掉
  const hy = -30 + dy + bob * 0.4
  OE(g, 0, hy, 7.6, 7.4, P.skin, P.hairDeep)
  R(g, -7.2, hy - 1, 14.4, 6.8, P.skin)
  // 下颌阴影
  R(g, -4.6, hy + 5.6, 9, 0.8, P.skinShade)
  // 后发 / 侧发：波波头，发梢到下颌
  E(g, 0, hy - 2.8, 8.8, 6.8, P.hair)
  E(g, -8.2, hy + 2.2, 2.6, 5.4, P.hair)
  E(g, 8.2, hy + 2.2, 2.6, 5.4, P.hair)
  // 刘海：中分留缝
  R(g, -8.2, hy - 7.6, 7.6, 3.8, P.hair)
  R(g, 0.6, hy - 7.6, 7.6, 3.8, P.hair)
  R(g, -1.4, hy - 7.8, 2.8, 2.2, P.hairDeep)
  R(g, -7.6, hy - 4.4, 2.4, 2, P.hair)
  R(g, 5.2, hy - 4.4, 2.4, 2, P.hair)
  // 发丝高光
  R(g, -6, hy - 7.4, 4.4, 0.9, P.hairHi)
  R(g, 1.6, hy - 7.4, 4.4, 0.9, P.hairHi)
  R(g, -8.8, hy - 1, 0.9, 4.8, P.hairHi)
  // 耳朵
  R(g, 7.2, hy + 0.8, 1.6, 2.8, P.ear)
  R(g, -8.8, hy + 0.8, 1.6, 2.8, P.ear)
  // 大眼睛：白眼底 + 棕虹膜 + 高光
  for (const ex of [-4.6, 0.8]) {
    OE(g, ex + 1.7, hy + 1.6, 2.3, 2.6, P.eyeWhite, P.hairDeep)
    E(g, ex + 1.8, hy + 1.7, 1.6, 1.9, P.iris)
    E(g, ex + 1.8, hy + 1.9, 0.95, 1.15, P.pupil)
    R(g, ex + 0.7, hy + 0.5, 1, 1, '#FFFFFF')
    R(g, ex + 2.6, hy + 2.6, 0.7, 0.7, 'rgba(255,255,255,.75)')
  }
  // 睫毛与眉
  R(g, -5.6, hy - 0.2, 3.8, 0.9, P.hairDeep)
  R(g, 1, hy - 0.2, 3.8, 0.9, P.hairDeep)
  R(g, -5.2, hy - 2.9, 3.2, 0.8, P.hairDeep)
  R(g, 1.8, hy - 2.9, 3.2, 0.8, P.hairDeep)
  // 腮红 / 鼻 / 嘴
  R(g, -6.6, hy + 4, 2.6, 1.1, P.blush)
  R(g, 4, hy + 4, 2.6, 1.1, P.blush)
  R(g, -0.4, hy + 3, 1, 0.7, P.skinShade)
  R(g, -1, hy + 4.6, 2, 0.9, P.mouth)
}

// ---------- 奶娃：黄色圆胖团子 ----------
function naiwa(g, pose, f) {
  const P = C.naiwa
  const c = pose === 'crouch' || pose === 'brace'
  const air = pose === 'air-up' || pose === 'air-down'
  const walk = pose === 'walk'
  const ph = (f / 8) * Math.PI * 2
  const sw = walk ? Math.sin(ph) : 0
  const dy = c ? 7 : pose === 'brace' ? 3 : 0
  const bob = walk ? Math.abs(Math.cos(ph)) * 1.1 : 0
  const lift = air ? (pose === 'air-up' ? 4 : 1) : 0

  // 脚
  if (air) {
    R(g, -9, -4 - lift, 6, 2.6, P.hand)
    R(g, 3, -5 - lift, 6, 2.6, P.hand)
  } else {
    R(g, -9 - sw * 1.4, -2.8, 6, 2.8, P.hand)
    R(g, 3 + sw * 1.4, -2.8, 6, 2.8, P.hand)
    R(g, -9 - sw * 1.4, -1, 6, 1, P.handHi)
    R(g, 3 + sw * 1.4, -1, 6, 1, P.handHi)
  }
  // 腿
  R(g, -7.4, -8 + dy * 0.4, 5, 6, P.bodyShade)
  R(g, 2.4, -8 + dy * 0.4, 5, 6, P.bodyShade)

  // 身体：下宽上窄的梨形
  OE(g, 0, -15 + dy, 9.4, 11.8, P.body, P.bodyDeep)
  E(g, 1.4, -15 + dy, 8.8, 11.2, P.bodyShade)
  E(g, -0.6, -15.4 + dy, 8.2, 10.6, P.body)
  // 头
  OE(g, 0, -26 + dy, 6.4, 6.6, P.body, P.bodyDeep)
  E(g, -1.4, -26.6 + dy, 5.2, 5.4, P.body)
  // 头顶小揪
  E(g, 0, -32.4 + dy, 1.5, 1.8, P.body)
  E(g, -0.4, -32.8 + dy, 0.9, 1, P.bodyHi)
  // 高光
  E(g, -3.8, -23.4 + dy, 2.4, 4.2, P.bodyHi)
  E(g, -6.4, -17.4 + dy, 1.5, 3.2, P.bodyHi)
  // 肚皮
  E(g, 1.4, -14.2 + dy, 6, 8.4, P.belly)
  E(g, 1.4, -11 + dy, 4.8, 4.2, P.bellyShade)
  E(g, 1.4, -12.8 + dy, 4.9, 5.2, P.belly)
  // 眼睛
  const ey = -27.6 + dy + bob * 0.2
  for (const sx of [-4.6, 1.6]) {
    OE(g, sx + 1.2, ey, 2.6, 2.8, P.eyeWhite, P.bodyDeep)
    E(g, sx + 1.3, ey - 0.1, 1.7, 1.9, P.eyeRim)
    E(g, sx + 1.4, ey - 0.1, 1.1, 1.3, P.pupil)
    R(g, sx + 0.5, ey - 1.6, 1, 1, '#FFFFFF')
  }
  // 嘴
  R(g, -2, -23.4 + dy, 4.2, 0.9, P.mouth)
  // 腮红
  R(g, -7.4, -25.4 + dy, 2, 1, '#E5A45C')
  R(g, 5.4, -25.4 + dy, 2, 1, '#E5A45C')

  // 手臂
  if (pose === 'hang' || pose === 'swing' || pose === 'hold') {
    R(g, -7.4, -33 + dy, 3.2, 13, P.body)
    R(g, 4.2, -33 + dy, 3.2, 13, P.body)
    E(g, -5.8, -33.6 + dy, 2, 2, P.hand)
    E(g, 5.8, -33.6 + dy, 2, 2, P.hand)
  } else if (pose === 'push') {
    R(g, 4, -20 + dy, 7.4, 3.4, P.body)
    E(g, 12, -18 + dy, 2.2, 2, P.hand)
  } else {
    E(g, -7.8 - sw * 1.2, -17.4 + dy, 2.6, 5.4, P.body)
    E(g, 7.8 + sw * 1.2, -17.4 + dy, 2.6, 5.4, P.body)
    E(g, -8 - sw * 1.2, -11.4 + dy, 2, 2.4, P.hand)
    E(g, 8 + sw * 1.2, -11.4 + dy, 2, 2.4, P.hand)
    R(g, -9.4 - sw * 1.2, -10 + dy, 1, 1.2, P.handHi)
    R(g, 6.8 + sw * 1.2, -10 + dy, 1, 1.2, P.handHi)
  }
}

// ---------- 牛来：黄毛牛角壮汉 ----------
function niulai(g, pose, f) {
  const P = C.niulai
  const c = pose === 'crouch' || pose === 'brace'
  const air = pose === 'air-up' || pose === 'air-down'
  const walk = pose === 'walk'
  const ph = (f / 8) * Math.PI * 2
  const sw = walk ? Math.sin(ph) : 0
  const dy = c ? 7 : pose === 'brace' ? 3 : 0
  const bob = walk ? Math.abs(Math.cos(ph)) * 1 : 0
  const lift = air ? (pose === 'air-up' ? 4 : 1) : 0

  // 尾巴
  R(g, -9.2, -14 + dy, 2, 7, P.fur)
  E(g, -9.4, -7 + dy, 1.6, 1.6, P.furDeep)

  // 后腿
  R(g, -8.4 - sw * 2.2, -11 + dy * 0.5, 5.4, 8.6, P.furShade)
  R(g, -9, -3.2, 6.6, 3.2, P.hoof)
  R(g, -5.6 - sw * 2.2, -3.2, 0.9, 3.2, P.hoofDark)
  if (air) {
    R(g, 2.2, -10 - lift + dy * 0.2, 5.4, 7.6, P.fur)
    R(g, 2.4, -4.4 - lift, 6.6, 3, P.hoof)
    R(g, 6, -4.4 - lift, 0.9, 3, P.hoofDark)
  } else {
    R(g, 2.2 + sw * 2.2, -11 + dy * 0.5, 5.4, 8.6, P.fur)
    R(g, 2.4 + sw * 2.2, -3.2, 6.6, 3.2, P.hoof)
    R(g, 6 + sw * 2.2, -3.2, 0.9, 3.2, P.hoofDark)
  }

  // 躯干
  OE(g, 0, -17.4 + dy, 8.6, 10.4, P.fur, P.furDeep)
  E(g, -1.8, -18.4 + dy, 4.6, 6.8, P.furHi)
  for (const [tx, ty] of [[-6.4, -24], [-5.6, -19], [6, -22], [6.4, -16], [-4.4, -12], [4.4, -11], [0, -8]]) {
    R(g, tx, ty + dy, 1, 1, P.furShade)
  }

  // 头
  const hy = -31 + dy + bob * 0.4
  OE(g, 0, hy, 8.2, 7.4, P.fur, P.furDeep)
  // 耳朵：下垂的牛耳
  E(g, -9, hy + 0.6, 3, 2.6, P.furDeep)
  E(g, -9, hy + 0.5, 2.5, 2.1, P.fur)
  R(g, -9.6, hy + 0.4, 1.6, 1.2, P.muzzleShade)
  E(g, 9, hy + 0.6, 3, 2.6, P.furDeep)
  E(g, 9, hy + 0.5, 2.5, 2.1, P.fur)
  R(g, 8, hy + 0.4, 1.6, 1.2, P.muzzleShade)
  // 牛角：三段向上外翻
  R(g, -7.4, hy - 9.4, 3, 3.8, P.horn)
  R(g, -9, hy - 12.8, 2.7, 3.8, P.horn)
  R(g, -10.4, hy - 15.4, 2.1, 3, P.horn)
  R(g, -11, hy - 16.2, 1.3, 1.5, P.hornHi)
  R(g, -7.4, hy - 9.4, 1.1, 3.8, P.hornDark)
  R(g, 4.4, hy - 9.4, 3, 3.8, P.horn)
  R(g, 6.3, hy - 12.8, 2.7, 3.8, P.horn)
  R(g, 8.3, hy - 15.4, 2.1, 3, P.horn)
  R(g, 9.7, hy - 16.2, 1.3, 1.5, P.hornHi)
  R(g, 6.3, hy - 9.4, 1.1, 3.8, P.hornDark)
  // 额顶毛
  R(g, -3.8, hy - 7.8, 7.6, 2, P.furHi)
  R(g, -1.6, hy - 8.8, 3.2, 1.2, P.furHi)
  R(g, -5, hy - 7, 1.2, 1.6, P.furShade)
  // 半眯眼
  for (const sx of [-5, 1.6]) {
    R(g, sx, hy - 1, 3.4, 2.6, P.eye)
    R(g, sx, hy - 1, 3.4, 1.1, P.furDeep)
    R(g, sx + 0.4, hy - 0.8, 1, 1, P.white)
  }
  // 眉
  R(g, -6.2, hy - 3.2, 4, 0.9, P.furDeep)
  R(g, 2.2, hy - 3.2, 4, 0.9, P.furDeep)
  // 口鼻
  OE(g, 0, hy + 3.2, 5.6, 3.8, P.muzzle, P.furDeep)
  R(g, -2.9, hy + 1.8, 1.2, 1.2, P.nostril)
  R(g, 1.7, hy + 1.8, 1.2, 1.2, P.nostril)
  R(g, -2.4, hy + 4.9, 4.8, 0.9, P.muzzleShade)
  R(g, -1.4, hy + 5.8, 2.8, 0.6, P.muzzleShade)

  // 手臂
  if (pose === 'hang' || pose === 'swing' || pose === 'hold') {
    R(g, -10, hy + 4, 3.2, 13, P.fur)
    R(g, 6.8, hy + 4, 3.2, 13, P.fur)
    E(g, -8.4, hy + 17, 2, 2, P.hand)
    E(g, 8.4, hy + 17, 2, 2, P.hand)
  } else if (pose === 'push') {
    R(g, 4, -20 + dy, 8.4, 3.6, P.fur)
    E(g, 12.8, -18 + dy, 2.2, 2, P.hand)
  } else {
    R(g, -10.4 - sw, -25.4 + dy, 3.2, 12, P.fur)
    R(g, 7.2 + sw, -25.4 + dy, 3.2, 12, P.fur)
    E(g, -8.8 - sw, -13.4 + dy, 2, 2.2, P.hand)
    E(g, 8.8 + sw, -13.4 + dy, 2, 2.2, P.hand)
  }
}

function pickDraw(char) {
  if (char === 'naiwa') return naiwa
  if (char === 'niulai') return niulai
  return doubao
}

// ---------- 离屏帧缓存 ----------
const cache = new Map()
const OUTLINE = { doubao: '#241814', naiwa: '#7A5712', niulai: '#6B4A06' }
function frameCanvas(char, pose, f) {
  const who = String(char)
  const key = `${who}|${pose}|${f}`
  let cv = cache.get(key)
  if (cv) return cv
  if (typeof document === 'undefined') return null
  cv = document.createElement('canvas')
  cv.width = SW
  cv.height = SH
  const g = cv.getContext('2d')
  g.imageSmoothingEnabled = false
  pickDraw(who)(g, pose, f)
  // 1px 深色描边：三种背景上都能把人从场景里拎出来
  try {
    const img = g.getImageData(0, 0, SW, SH)
    const d = img.data
    const solid = new Uint8Array(SW * SH)
    for (let i = 0, p = 0; i < d.length; i += 4, p++) solid[p] = d[i + 3] > 24 ? 1 : 0
    const hex = OUTLINE[who] || '#241814'
    const or = parseInt(hex.slice(1, 3), 16)
    const og = parseInt(hex.slice(3, 5), 16)
    const ob = parseInt(hex.slice(5, 7), 16)
    for (let y = 0; y < SH; y++) {
      for (let x = 0; x < SW; x++) {
        const p = y * SW + x
        if (solid[p]) continue
        const near = (x > 0 && solid[p - 1]) || (x < SW - 1 && solid[p + 1]) || (y > 0 && solid[p - SW]) || (y < SH - 1 && solid[p + SW])
        if (!near) continue
        const i = p * 4
        d[i] = or
        d[i + 1] = og
        d[i + 2] = ob
        d[i + 3] = 255
      }
    }
    g.putImageData(img, 0, 0)
  } catch (e) { /* 离屏取图失败时退回无描边 */ }
  cache.set(key, cv)
  return cv
}

export function drawCharacter(ctx, a, t) {
  const char = C[a.skin] ? a.skin : 'doubao'
  const { pose, f } = frameKey(a)
  if (pose === 'dead') return drawDeadCharacter(ctx, a, t)
  const cv = frameCanvas(char, pose, f)
  if (!cv) return
  ctx.save()
  if (a.state === 'teleport') ctx.globalAlpha = Math.max(0.08, a.tpT / 0.35)
  const w = SW * U
  const h = SH * U
  const dx = Math.round(a.x - FX * U)
  const dy = Math.round(a.y - FY * U)
  ctx.imageSmoothingEnabled = false
  if (a.facing < 0) {
    ctx.translate(dx + w, dy)
    ctx.scale(-1, 1)
    ctx.drawImage(cv, 0, 0, w, h)
  } else {
    ctx.drawImage(cv, dx, dy, w, h)
  }
  ctx.restore()
}

function drawDeadCharacter(ctx, a, t) {
  const char = C[a.skin] ? a.skin : 'doubao'
  const pose = a.pose || '湿纸摊平'
  if (pose === '两个墨团对滚') {
    for (const sgn of [-1, 1]) {
      const bx = a.x + sgn * 30
      ctx.save()
      ctx.globalAlpha = 0.9
      ctx.fillStyle = '#1A1918'
      ctx.beginPath()
      ctx.arc(bx, a.y - 26, 26, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#6E6A61'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(bx, a.y - 26, 16, t * 6 * sgn, t * 6 * sgn + 1.8)
      ctx.stroke()
      ctx.fillStyle = '#F3EAD7'
      for (const dx of [-7, 7]) {
        ctx.beginPath()
        ctx.arc(bx + dx, a.y - 30, 3, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }
    return
  }
  if (pose === '湿纸摊平' || pose === '墨点四溅') {
    const k = Math.max(0, Math.min(1, 1 - a.deadT / 0.5))
    ctx.save()
    ctx.globalAlpha = 0.78
    ctx.fillStyle = '#1A1918'
    ctx.beginPath()
    ctx.ellipse(a.x, a.y - 4, 40 + k * 16, 11 + k * 4, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1
    ctx.fillStyle = '#F3EAD7'
    for (const dx of [-11, 11]) {
      ctx.beginPath()
      ctx.arc(a.x + dx, a.y - 6, 3.2, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.strokeStyle = '#F3EAD7'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(a.x - 5, a.y + 1)
    ctx.quadraticCurveTo(a.x, a.y + 4, a.x + 5, a.y + 1)
    ctx.stroke()
    if (pose === '墨点四溅') {
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2
        ctx.beginPath()
        ctx.arc(a.x + Math.cos(ang) * (36 + k * 30), a.y - 8 + Math.sin(ang) * (16 + k * 20), 4 - k * 2, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.restore()
    return
  }
  // 背手定格 / 狗熊哆嗦毛：站定灰调 + X 眼
  ctx.save()
  const jx = pose === '狗熊哆嗦毛' ? Math.sin(t * 44) * 4 : 0
  ctx.translate(jx, 0)
  const cv = frameCanvas(char, 'idle', 0)
  if (cv) {
    ctx.globalAlpha = 0.9
    ctx.imageSmoothingEnabled = false
    const w = SW * U
    const h = SH * U
    const dx = Math.round(a.x - FX * U)
    const dy = Math.round(a.y - FY * U)
    if (a.facing < 0) {
      ctx.translate(dx + w, dy)
      ctx.scale(-1, 1)
      ctx.drawImage(cv, 0, 0, w, h)
    } else ctx.drawImage(cv, dx, dy, w, h)
  }
  ctx.globalAlpha = 1
  ctx.strokeStyle = '#1A1918'
  ctx.lineWidth = 2.4
  const hy = a.y - 30 * 3
  for (const dx of [-7, 7]) {
    ctx.beginPath()
    ctx.moveTo(a.x + dx - 4, hy - 4)
    ctx.lineTo(a.x + dx + 4, hy + 4)
    ctx.moveTo(a.x + dx + 4, hy - 4)
    ctx.lineTo(a.x + dx - 4, hy + 4)
    ctx.stroke()
  }
  ctx.restore()
}

// 合体球：两个人的配色各一半
export function drawMergeBall(ctx, b, chars, t, limit) {
  if (!b) return
  const r = b.r
  ctx.save()
  ctx.translate(b.x, b.y - r)
  ctx.save()
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.clip()
  const cA = C[chars[0]] || C.doubao
  const cB = C[chars[1]] || C.naiwa
  ctx.fillStyle = cA.body || cA.cloth
  ctx.fillRect(-r, -r, r, r * 2)
  ctx.fillStyle = cB.body || cB.cloth
  ctx.fillRect(0, -r, r, r * 2)
  ctx.fillStyle = 'rgba(26,25,24,0.12)'
  ctx.fillRect(-2, -r, 4, r * 2)
  ctx.restore()
  ctx.strokeStyle = '#1A1918'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.stroke()
  ctx.rotate(b.roll)
  ctx.strokeStyle = 'rgba(26,25,24,0.18)'
  ctx.lineWidth = 3
  for (let i = 0; i < 3; i++) {
    ctx.beginPath()
    ctx.arc(0, 0, r - 14 - i * 9, i * 1.5, i * 1.5 + 1.1)
    ctx.stroke()
  }
  ctx.rotate(-b.roll)
  for (const sgn of [-1, 1]) {
    const ex = sgn * 15
    const blink = Math.sin(t * 3 + sgn) > 0.95 ? 0.25 : 1
    ctx.fillStyle = '#FFF8EE'
    ctx.beginPath()
    ctx.ellipse(ex, -6, 8, 8 * blink, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#2A2010'
    ctx.beginPath()
    ctx.arc(ex + 2, -6, 3.4, 0, Math.PI * 2)
    ctx.fill()
  }
  const left = Math.max(0, 1 - b.t / limit)
  ctx.strokeStyle = '#B23A2C'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.arc(0, 0, r + 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left)
  ctx.stroke()
  ctx.restore()
}

// 选人页 / 结算页用的大幅预览：按高度自适应，脚底贴底
export function drawPortrait(ctx, char, x, y, h, t) {
  const cv = frameCanvas(char, 'idle', Math.floor(t * 2.2) % 2)
  if (!cv) return
  const scale = h / (FY * U)
  const w = SW * U * scale
  const hh = SH * U * scale
  ctx.save()
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(cv, Math.round(x - w / 2), Math.round(y - hh), Math.round(w), Math.round(hh))
  ctx.restore()
}

export function clearSpriteCache() {
  cache.clear()
}

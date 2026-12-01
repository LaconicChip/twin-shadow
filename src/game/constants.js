// 全局常量与动作枚举。
// 键位原则：每人只在自己那一侧用四个方向键 + 两个额外键（互动 / 推）。
// 影一 A D W S + 空格 Q；影二 ← → ↑ ↓ + Enter /。
export const VIEW_W = 1920
export const VIEW_H = 1080
export const STEP = 1 / 60

export const ACTIONS = Object.freeze({
  LEFT: 'left',
  RIGHT: 'right',
  JUMP: 'jump',
  CROUCH: 'crouch',
  ACT: 'act',
  PUSH: 'push',
  SWITCH: 'switch',
})

export const STYLES = Object.freeze(['ink', 'cartoon', 'pixel'])

export const LAYERS = Object.freeze(['scene', 'actor', 'ui'])

export const CHAR_IDS = Object.freeze(['A', 'B'])

export const PHYS = Object.freeze({
  gravity: 3050,
  moveSpeed: 465,
  accelGround: 5200,
  accelAir: 3300,
  frictionGround: 5600,
  frictionAir: 1100,
  jumpVel: 1000,
  jumpCut: 0.44,
  maxFall: 1520,
  fastFall: 1500,
  actorW: 48,
  actorH: 100,
  crouchH: 62,
  coyote: 0.1,
  jumpBuffer: 0.12,
  beatBoost: 1.07,
  rideEpsilon: 0.5,
})

export const RULES = Object.freeze({
  failFreeze: 0.5,
  respawnDelay: 0.42,
  maxFails: 3,
  syncWindow: 0.8,
  plateHold: 4,
  pullCooldown: 3,
  pullRange: 96,
  mergeRange: 62,
  mergeLimit: 2.5,
  stackLimit: 2.5,
  pushDist: 64,
  pushCooldown: 3,
  pushStun: 0.3,
  dropRespawn: 3,
  dropCarry: 8,
  teachTime: 3,
  cheerTime: 1.5,
  transitionTime: 0.5,
  holdTolerance: 1.5,
  springHeight: 210,
  reverseTime: 6,
  maxSoloSwitches: 9,
  hitstop: 0.05,
})

export const KEYMAP = Object.freeze({
  A: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', crouch: 'KeyS', act: 'KeyF', push: 'KeyG' },
  B: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', crouch: 'ArrowDown', act: 'Enter', push: 'Slash' },
})

export const RHYTHM = Object.freeze({ MEET: '汇合点', SPLIT: '分离点', NORMAL: '普通' })

export const STYLE_LABEL = Object.freeze({ ink: '水墨', cartoon: '卡通', pixel: '像素' })
export const STYLE_COLOR = Object.freeze({ ink: '#7C7468', cartoon: '#8FC7D6', pixel: '#B9CFA1' })

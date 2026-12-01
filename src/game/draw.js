// 分段抽卡。规则（v2 重写）：
//   D1 只接普通池，函数签名里没有 finalLevel。
//   D2 普通池按 stage 分 4 段，每段 3 关。
//   D3 抽取顺序恒为 1→2→3→4，每段恰好 1 关。
//   D5 同局机制族去重。
//   D6 尽量避开上一局同段出现过的关卡。
//   D7 至少 1 个汇合点 + 1 个分离点。
//   D9 画风种类 ≥ 3。
// 做法是枚举 3^4 种组合再筛选，天然不会出现「最终关混进普通池」或「跨段乱抽」。
import { makeRNG, shuffle } from './rng.js'
import { RHYTHM } from './constants.js'

export const DRAW_RULES = Object.freeze(['D1', 'D2', 'D3', 'D5', 'D6', 'D7', 'D9'])
export const STAGES = 4

export function buildSequence(normalLevelPool, options = {}) {
  if (!Array.isArray(normalLevelPool) || normalLevelPool.length === 0) {
    throw new Error('抽卡失败：普通池为空')
  }
  if (options && Object.prototype.hasOwnProperty.call(options, 'finalLevel')) {
    throw new Error('抽卡失败：buildSequence 不接收 finalLevel')
  }
  const rng = options.rng || makeRNG(options.seed ?? Date.now())
  const history = normalizeHistory(options.history)

  const pools = {}
  for (const lv of normalLevelPool) {
    if (!lv || lv.id === 'final') throw new Error('抽卡失败：最终关不得进入普通池')
    const s = Number(lv.stage)
    if (!(s >= 1 && s <= STAGES)) throw new Error(`抽卡失败：关卡 ${lv.id} 的 stage 非法（${lv.stage}）`)
    ;(pools[s] ||= []).push(lv)
  }
  for (let s = 1; s <= STAGES; s++) {
    if (!pools[s] || pools[s].length < 3) throw new Error(`抽卡失败：第 ${s} 段候选不足 3 关`)
  }

  const combos = []
  for (const a of pools[1]) for (const b of pools[2]) for (const c of pools[3]) for (const d of pools[4]) {
    const seq = [a, b, c, d]
    const score = scoreSequence(seq)
    if (score.hard) combos.push({ seq, score })
  }
  if (combos.length === 0) throw new Error('抽卡失败：没有任何组合能同时满足机制族去重、汇合点/分离点与画风 ≥3')

  for (const item of combos) {
    item.score.fresh = item.seq.filter((lv) => !history[lv.stage].includes(lv.id)).length
  }
  const bestFresh = Math.max(...combos.map((c) => c.score.fresh))
  const tier = shuffle(rng, combos.filter((c) => c.score.fresh === bestFresh))
  return tier[0].seq.slice()
}

function scoreSequence(seq) {
  const families = new Set(seq.map((lv) => lv.mechanicFamily))
  const roles = new Set(seq.map((lv) => lv.rhythmRole))
  const styles = new Set(seq.map((lv) => lv.artStyle))
  const familyOk = families.size === seq.length
  const meetOk = roles.has(RHYTHM.MEET)
  const splitOk = roles.has(RHYTHM.SPLIT)
  const styleOk = styles.size >= 3
  return { hard: familyOk && meetOk && splitOk && styleOk, familyOk, meetOk, splitOk, styleOk }
}

function normalizeHistory(history) {
  const out = { 1: [], 2: [], 3: [], 4: [] }
  const list = Array.isArray(history) ? history : []
  for (const item of list) {
    if (!item) continue
    if (typeof item === 'string' || typeof item === 'number') {
      const n = Number(item)
      if (Number.isInteger(n) && n >= 1 && n <= 12) out[Math.ceil(n / 3)].push(String(n).padStart(2, '0'))
      continue
    }
    const id = String(item.id)
    const stage = Number(item.stage)
    if (id && stage >= 1 && stage <= 4) out[stage].push(id)
  }
  return out
}

// 给测试与流程校验用
export function validateSequence(seq) {
  if (!Array.isArray(seq) || seq.length !== 4) return false
  if (seq.some((lv) => !lv || lv.id === 'final')) return false
  if (seq.map((lv) => Number(lv.stage)).join() !== '1,2,3,4') return false
  return scoreSequence(seq).hard
}

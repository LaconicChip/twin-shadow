// 梗文案、语气词映射与预算审计（规格第 8 章）。
// 梗只进素材 / 音效 / 文案三层，不进玩法骨架，也不进游戏名与机制名。
// 叠加层演出（失败定格、击掌、通用吐槽）不占梗预算。

export const MEME_BUDGET = 3 // 全篇同一梗出现次数上限

// 各关三层文案。key 为关卡 id；每条文案标注所用梗名，非梗文案 meme 为 null。
export const LINES = {
  '01': {
    teach: { text: '重的一头低，轻的一头高', meme: null },
    caption: { text: '压个桥而已，当个事儿办', meme: '当个事儿办' },
    fail: { text: '咕咕嘎嘎', meme: '咕咕嘎嘎' },
    clear: { text: '牛来，桥稳了', meme: null },
    stickers: ['牛来'],
    motifs: { enter: 'ink', trigger: 'bridge', fail: '咕咕嘎嘎', cheer: 'clap' },
  },
  '02': {
    teach: { text: '一人扛箱，一人站上配重板', meme: null },
    caption: { text: '规矩不能坏，箱子不能歪', meme: '规矩不能坏' },
    fail: { text: '箱子砸脚了', meme: null },
    clear: { text: '抬过去了', meme: null },
    stickers: ['功夫小猫'],
    motifs: { enter: 'pixel', trigger: 'box', fail: 'bonk', cheer: 'clap' },
  },
  '04': {
    teach: { text: '踩住拉绳，吊台才会升', meme: null },
    caption: { text: '这事儿，当个事儿办', meme: '当个事儿办' },
    fail: { text: '绳子滑了', meme: null },
    clear: { text: '上来了', meme: null },
    stickers: ['开爪'],
    motifs: { enter: 'ink', trigger: 'lift', fail: 'splash', cheer: 'clap' },
  },
  '07': {
    teach: { text: '按互动化作桥板，让队友踩过去', meme: null },
    caption: { text: '身子不能动，规矩不能坏', meme: '规矩不能坏' },
    fail: { text: '咕咕嘎嘎', meme: '咕咕嘎嘎' },
    clear: { text: '过沟了', meme: null },
    stickers: ['奶娃'],
    motifs: { enter: 'pixel', trigger: 'morph', fail: '咕咕嘎嘎', cheer: 'clap' },
  },
  '10': {
    teach: { text: '踩着鼓点起跳，会跳得更高', meme: null },
    caption: { text: '别抢拍，跟着鼓走', meme: null },
    fail: { text: '摔成湿纸', meme: null },
    clear: { text: '助我破鼎', meme: '助我破鼎' },
    stickers: ['疯狂的鸽子'],
    motifs: { enter: 'ink', trigger: 'beat', fail: 'splash', cheer: 'clap' },
  },
  '03': {
    teach: { text: '两块石板，0.8 秒内一起踩', meme: null },
    caption: { text: '先陪我验个牌', meme: '我要验牌' },
    fail: { text: '差了半拍', meme: null },
    clear: { text: '门开了', meme: null },
    stickers: ['闪身步'],
    motifs: { enter: 'cartoon', trigger: 'door', fail: 'offbeat', cheer: 'clap' },
  },
  '05': {
    teach: { text: '一人抓稳锚点，一人抓绳摆荡', meme: null },
    caption: { text: '松手之前，先喊一声', meme: null },
    fail: { text: '爱你老己，再来一次', meme: '爱你老己' },
    clear: { text: '过江', meme: null },
    stickers: ['闪身步'],
    motifs: { enter: 'ink', trigger: '科目三', fail: 'splash', cheer: 'clap' },
  },
  '08': {
    teach: { text: '贴在一起，一起按跳，合成一个球', meme: null },
    caption: { text: '滚过尖刺，2.5 秒内散开', meme: null },
    fail: { text: '扎到了', meme: null },
    clear: { text: '哭哭马，过了', meme: '哭哭马' },
    stickers: ['喵脆角小猫'],
    motifs: { enter: 'cartoon', trigger: '科目三', fail: 'bonk', cheer: 'clap' },
  },
  '06': {
    teach: { text: '影二走近，台子才显出真假', meme: null },
    caption: { text: '我要验牌，这桥是真的吗', meme: '我要验牌' },
    fail: { text: '我是酱板鸭', meme: '雪山救狐狸' },
    clear: { text: '都是真的', meme: null },
    stickers: ['喵脆角小猫'],
    motifs: { enter: 'cartoon', trigger: 'reveal', fail: 'splash', cheer: 'clap' },
  },
  '09': {
    teach: { text: '一人留守踩住机关，传送门才亮', meme: null },
    caption: { text: '这事儿，当个事儿办', meme: '当个事儿办' },
    fail: { text: '门灭了', meme: null },
    clear: { text: '真棒，上来了', meme: '胡萝卜纸巾猫' },
    stickers: ['豆包'],
    motifs: { enter: 'pixel', trigger: 'portal', fail: 'lamp', cheer: 'clap' },
  },
  '11': {
    teach: { text: '两侧同时推，推力条要齐', meme: null },
    caption: { text: '别一个人使猛劲', meme: null },
    fail: { text: '助我破鼎，再推一把', meme: '助我破鼎' },
    clear: { text: '牛来！', meme: '牛来' },
    stickers: ['养龙虾'],
    motifs: { enter: 'cartoon', trigger: 'push', fail: '牛来', cheer: 'clap' },
  },
  '12': {
    teach: { text: '收齐 8 滴，抛进对岸的池子', meme: null },
    caption: { text: '没有倒计时，慢慢来', meme: null },
    fail: { text: '爱你老己，不急', meme: '爱你老己' },
    clear: { text: '夯爆了，白嫖通关', meme: '夯爆了' },
    stickers: ['功夫小猫'],
    motifs: { enter: 'pixel', trigger: 'drop', fail: '爱你老己', cheer: 'clap' },
  },
  final: {
    teach: { text: '三段机关，一张图', meme: null },
    caption: { text: '最后一段，站稳', meme: null },
    fail: { text: '咕咕嘎嘎', meme: '咕咕嘎嘎' },
    clear: { text: '牛来！', meme: '牛来' },
    cheerLine: { text: '夯爆了', meme: '夯爆了' },
    stickers: ['豆包'],
    motifs: { enter: 'final', trigger: 'bridge', fail: '咕咕嘎嘎', cheer: 'lazyClap' },
  },
}

// 通用（非梗）吐槽，失败时随机出现在角色头顶。
export const GENERIC_QUIPS = ['扑通', '就差一点', '再来', '稳住']

export function linesFor(levelId) {
  return LINES[levelId] || LINES['01']
}

// 审计全篇梗触点：返回每个梗的出现次数、逐关触点数与违例项。
export function auditMemeBudget(levels) {
  const counts = {}
  const byLevel = {}
  const violations = []
  const touch = (id, tags) => {
    byLevel[id] = tags.length
    if (tags.length < 3 || tags.length > 5) violations.push(`${id} 触点数 ${tags.length} 不在 3~5`)
    const layers = new Set(tags.map((t) => t.split(':')[0]).filter((l) => l !== '笑点'))
    for (const layer of ['素材', '音效', '文案']) {
      if (!layers.has(layer)) violations.push(`${id} 缺少${layer}层触点`)
    }
    for (const tag of tags) {
      const meme = tag.split(':')[1]
      if (!meme) continue
      counts[meme] = (counts[meme] || 0) + 1
    }
  }
  for (const lv of levels.normalLevelPool || []) touch(lv.id, lv.memeTags || [])
  if (levels.finalLevel) touch(levels.finalLevel.id, levels.finalLevel.memeTags || [])
  for (const [meme, n] of Object.entries(counts)) {
    if (n > MEME_BUDGET) violations.push(`梗「${meme}」出现 ${n} 次，超过上限 ${MEME_BUDGET}`)
  }
  const used = Object.values(LINES).length
  return {
    counts,
    byLevel,
    violations,
    max: Math.max(0, ...Object.values(counts)),
    pass: violations.length === 0,
    documentedLevels: used,
  }
}

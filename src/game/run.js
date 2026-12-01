// 一局的流程组装：普通关序列 + 固定最终关。
// finalLevel 只在本文件出现一次：强制追加、恒为末位、次数恒为 1（R2 / D8）。
// v2 追加校验：最终关必须是五段、每段有自己的机关，且不得照搬任何普通关地形。
import { validateSequence } from './draw.js'

export function composeRun(sequence, finalLevel) {
  if (!validateSequence(sequence)) throw new Error('开局中止：普通关序列不合规')
  if (!finalLevel || finalLevel.id !== 'final' || finalLevel.stage !== null) {
    throw new Error('开局中止：finalLevel 非法（id 须为 final，stage 须为 null）')
  }
  const segs = finalLevel.segments
  if (!Array.isArray(segs) || segs.length !== 5) throw new Error('开局中止：最终关必须是五段')
  for (const seg of segs) {
    if (!seg.mechanismParams || !seg.mechanismParams.kind) throw new Error('开局中止：最终关每段都要有自己的机关')
    const stamp = JSON.stringify(seg.terrainBlocks)
    for (const lv of sequence) {
      if (JSON.stringify(lv.terrainBlocks) === stamp) {
        throw new Error(`开局中止：最终关「${seg.title}」照搬了普通关 ${lv.id} 的地形`)
      }
    }
  }
  const run = [...sequence.map((lv) => lv), finalLevel]
  assertRun(run)
  return run
}

export function assertRun(run) {
  const ok =
    Array.isArray(run) && run.length === 5 &&
    run[4].id === 'final' &&
    run.filter((lv) => lv && lv.id === 'final').length === 1 &&
    run.slice(0, 4).map((lv) => Number(lv.stage)).join() === '1,2,3,4' &&
    new Set(run.slice(0, 4).map((lv) => lv.artStyle)).size >= 3
  if (!ok) throw new Error('开局中止：序列校验失败（长度 / 末位 final / 段顺序 / 画风种类）')
  return ok
}

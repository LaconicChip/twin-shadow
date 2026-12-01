// Canvas 内 HUD：只留关名、计时、失败点与必要计数。
// 机关说明、键位表、目标长句都移出局内，避免文字切割画面。
import { RULES, STYLE_LABEL } from '../game/constants.js'
import { sceneShake } from './styles.js'

const INK = '#15120E'
const GREY = '#7C7468'
const SEAL = '#B03A2C'
const FONT = '"Noto Serif CJK SC","Source Han Serif SC","Songti SC","STZhongsong","STSong","SimSun",serif'
const LATIN = 'Georgia,"Times New Roman",serif'

function setFont(ctx, size, weight = 'normal', latin = false) {
  ctx.font = `${weight} ${size}px ${latin ? LATIN : FONT}`
}

export function drawHUD(ctx, scene, t) {
  if (scene.hudVisible === false) return
  ctx.save()
  const lv = scene.level
  const styleName = STYLE_LABEL[scene.style] || ''
  const title = lv.segmentTitle || lv.name

  // 左上：朱砂段印 + 关名
  ctx.fillStyle = SEAL
  ctx.fillRect(56, 42, 44, 80)
  ctx.fillStyle = '#F8F1E2'
  setFont(ctx, 16, 'bold')
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  if (lv.stage) {
    ctx.fillText(`第${lv.stage}`, 78, 66)
    ctx.fillText('段', 78, 96)
  } else {
    ctx.fillText('终', 78, 66)
    ctx.fillText('章', 78, 96)
  }
  setFont(ctx, 36, 'bold')
  ctx.textAlign = 'left'
  ctx.fillStyle = INK
  ctx.fillText(title, 120, 74)
  setFont(ctx, 14)
  ctx.fillStyle = GREY
  ctx.fillText(`${lv.mechanicFamily || ''} · ${styleName}`, 122, 104)
  ctx.strokeStyle = 'rgba(21,18,14,.24)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(120, 118)
  ctx.lineTo(120 + Math.min(400, 50 + title.length * 36), 118)
  ctx.stroke()

  // 右上：计时 + 失败点
  const rx = 1860
  setFont(ctx, 26, 'normal', true)
  ctx.textAlign = 'right'
  ctx.fillStyle = INK
  ctx.fillText(formatTime(scene.time), rx, 70)
  setFont(ctx, 13)
  ctx.fillStyle = GREY
  ctx.fillText(scene.mode === 'duo' ? '双人同屏' : `单人 · 影${scene.active === 'A' ? '一' : '二'}`, rx, 96)
  for (let i = 0; i < RULES.maxFails; i++) {
    ctx.beginPath()
    ctx.arc(rx - 122 + i * 20, 76, 4.5, 0, Math.PI * 2)
    ctx.fillStyle = i < scene.fails ? SEAL : 'rgba(21,18,14,0.14)'
    ctx.fill()
  }

  // 关 12：竖排墨池计数
  if (scene.mech.kind === 'drops') {
    const m = scene.mech
    ctx.fillStyle = 'rgba(21,18,14,.82)'
    ctx.fillRect(1792, 132, 68, 104)
    ctx.strokeStyle = 'rgba(248,241,226,.28)'
    ctx.strokeRect(1792.5, 132.5, 67, 103)
    ctx.fillStyle = SEAL
    ctx.fillRect(1800, 140, 52, 34)
    setFont(ctx, 20, 'bold')
    ctx.textAlign = 'center'
    ctx.fillStyle = '#F8F1E2'
    ctx.fillText('墨', 1826, 162)
    setFont(ctx, 20, 'bold', true)
    ctx.fillStyle = m.count >= m.p.target ? '#E9C86A' : '#F8F1E2'
    ctx.fillText(`${m.count}/${m.p.target}`, 1826, 208)
  }

  // 角色头顶短句：去掉纸框，只留一行墨字
  const sh = sceneShake(scene)
  for (const a of scene.actors) {
    if (!a.quip || a.quipT <= 0 || a.state === 'merged') continue
    ctx.globalAlpha = Math.min(1, a.quipT / 0.3)
    setFont(ctx, 22)
    const x = a.x - (scene.camRenderX || 0) + sh.x
    const y = a.y + sh.y - 142
    ctx.textAlign = 'center'
    ctx.fillStyle = 'rgba(21,18,14,.85)'
    ctx.shadowColor = 'rgba(248,241,226,.9)'
    ctx.shadowBlur = 8
    ctx.fillText(a.quip, x, y)
    ctx.shadowBlur = 0
    ctx.fillStyle = SEAL
    ctx.beginPath()
    ctx.arc(x - ctx.measureText(a.quip).width / 2 - 10, y - 7, 3, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1
  }

  // 三次失败重置：细纸条，不用黑块
  if (scene.banner > 0) {
    ctx.globalAlpha = Math.min(1, scene.banner)
    ctx.fillStyle = 'rgba(248,241,226,.95)'
    ctx.fillRect(720, 470, 480, 62)
    ctx.strokeStyle = SEAL
    ctx.lineWidth = 2
    ctx.strokeRect(721, 471, 478, 60)
    setFont(ctx, 26, 'bold')
    ctx.fillStyle = INK
    ctx.textAlign = 'center'
    ctx.fillText('三次失败 · 本关重来', 960, 510)
    ctx.globalAlpha = 1
  }

  if (scene.rich && scene.rich.reversed) {
    ctx.fillStyle = SEAL
    setFont(ctx, 64, 'bold')
    ctx.textAlign = 'right'
    ctx.fillText('反', 1846, 306)
  }
  ctx.restore()
}

function formatTime(sec) {
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

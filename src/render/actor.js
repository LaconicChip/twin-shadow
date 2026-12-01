// 角色层：像素角色（豆包 / 奶娃 / 牛来）+ 状态特效。
// 造型由 sprites.js 提供，本文件只管朝向、特效和单人指示。
import { sceneShake } from './styles.js'
import { drawCharacter, drawMergeBall, CHAR_META } from './sprites.js'

const INK = '#1A1918'
const GREY = '#7C7468'
const SEAL = '#B03A2C'
const PAPER = '#F8F1E2'

export function drawActor(ctx, a, t, waterY) {
  ctx.save()
  if (a.jitter > 0) ctx.translate(Math.sin(t * 46) * 18, 0)
  if (a.stunPose === '狗熊哆嗦毛') ctx.translate(Math.sin(t * 40) * 4, 0)
  // 落地压扁：只做 2px 的下沉，不缩放像素图
  const squat = a.squash > 0 ? Math.round((a.squash / 0.16) * 2) : 0
  // 脚下淡墨影，让人物站在场景里而不是浮着
  ctx.save()
  ctx.globalAlpha = 0.16
  ctx.fillStyle = INK
  ctx.beginPath()
  ctx.ellipse(a.x, a.y + 1, 30, 7, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
  ctx.translate(0, squat)
  drawCharacter(ctx, a, t)
  ctx.translate(0, -squat)

  if (a.state !== 'dead') drawStatusFx(ctx, a, t, waterY)
  ctx.restore()
}

function drawStatusFx(ctx, a, t, waterY) {
  const headY = a.y - 108
  if (a.inkFace > 0) {
    ctx.save()
    ctx.globalAlpha = Math.min(1, a.inkFace)
    ctx.fillStyle = INK
    for (const [dx, dy, r] of [[-8, -4, 8], [8, 2, 7], [0, 9, 6], [4, -10, 5]]) {
      ctx.beginPath()
      ctx.arc(a.x + dx, headY + 34 + dy, r, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }
  if (a.bump > 0) {
    const k = Math.min(1, (1.2 - a.bump) * 4)
    ctx.save()
    ctx.fillStyle = INK
    ctx.globalAlpha = 0.8
    ctx.beginPath()
    ctx.ellipse(a.x, headY + 4, 11 * k, 16 * k, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  if (a.hatLost > 0) {
    const k = 1 - a.hatLost
    const hx2 = a.x - a.facing * 14 - a.facing * k * 70
    const hy2 = headY + 18 + k * k * 150
    ctx.save()
    ctx.strokeStyle = INK
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(hx2, hy2, 14, Math.PI, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(hx2 - 22, hy2)
    ctx.lineTo(hx2 + 22, hy2)
    ctx.stroke()
    ctx.fillStyle = SEAL
    ctx.beginPath()
    ctx.arc(hx2, hy2, 4, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  if (a.bang > 0) {
    ctx.save()
    ctx.fillStyle = SEAL
    ctx.font = 'bold 40px "Songti SC","STSong","SimSun",serif'
    ctx.textAlign = 'center'
    ctx.globalAlpha = Math.min(1, a.bang * 2)
    ctx.fillText('!', a.x, headY - 6)
    ctx.restore()
  }
  if (a.flash > 0) {
    ctx.save()
    ctx.strokeStyle = SEAL
    ctx.globalAlpha = Math.min(1, a.flash) * 0.9
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(a.x, a.y - 54, 64, 0, Math.PI * 2)
    ctx.stroke()
    ctx.globalAlpha = Math.min(1, a.flash) * 0.25
    ctx.beginPath()
    ctx.arc(a.x, a.y - 54, 74, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }
  if (a.carrying) {
    ctx.save()
    ctx.globalAlpha = 0.9
    ctx.fillStyle = SEAL
    ctx.beginPath()
    ctx.arc(a.x, headY - 14, 5, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  void waterY
}

export function drawActors(ctx, scene, t) {
  const sh = sceneShake(scene)
  ctx.save()
  ctx.translate(sh.x, sh.y)
  for (const a of scene.actors) {
    if (a.state === 'merged') continue
    if (a.state === 'morph') continue
    if (a.state === 'swing') {
      ctx.save()
      ctx.strokeStyle = INK
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.arc(a.x, scene.mech.endY, 6, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }
    drawActor(ctx, a, t, scene.waterY)
  }
  drawMergeBall(ctx, scene.mech.ball, [scene.skins.A, scene.skins.B], t, scene.mech.p.limit || 2.5)
  if (scene.mode === 'solo') drawSoloMarker(ctx, scene, t)
  ctx.restore()
}

function drawSoloMarker(ctx, scene, t) {
  for (const a of scene.actors) {
    if (a.state === 'dead' || a.state === 'merged' || a.state === 'morph') continue
    const active = a.id === scene.active
    if (active) {
      const bob = Math.sin(t * 4) * 3
      const y = a.y - 132 + bob
      ctx.save()
      ctx.fillStyle = SEAL
      ctx.beginPath()
      ctx.moveTo(a.x, y + 12)
      ctx.lineTo(a.x - 9, y)
      ctx.lineTo(a.x + 9, y)
      ctx.closePath()
      ctx.fill()
      ctx.globalAlpha = 0.35
      ctx.beginPath()
      ctx.ellipse(a.x, a.y + 2, 24, 5, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    } else {
      ctx.save()
      ctx.strokeStyle = GREY
      ctx.globalAlpha = 0.45
      ctx.setLineDash([5, 7])
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.ellipse(a.x, a.y + 2, 26, 6, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }
  }
}

// 选人页与调试用：单个角色预览
export function drawActorPreview(ctx, skin, x, y, h, t) {
  const cvChar = CHAR_META[skin] ? skin : 'doubao'
  const a = {
    id: 'A', skin: cvChar, x, y, facing: 1, state: 'normal', onGround: true, vx: 0, crouch: false,
    walkPhase: 0, stun: 0, stunPose: null, pushing: false, holdingAnchor: false, flash: 0,
    inkFace: 0, hatLost: 0, bump: 0, bang: 0, jitter: 0, deadT: 0, tpT: 0, animT: t,
  }
  drawCharacter(ctx, a, t)
}

export function drawBall(ctx, scene, t) {
  drawMergeBall(ctx, scene.mech.ball, [scene.skins.A, scene.skins.B], t, scene.mech.p.limit || 2.5)
}

export { PAPER as ACTOR_PAPER }

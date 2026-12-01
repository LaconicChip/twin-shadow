<template>
  <div class="stage">
    <div class="frame" :style="frameStyle">
      <canvas ref="cv" class="game" width="1920" height="1080"></canvas>

      <SelectScreen v-if="phase === 'select'" @select="onSelect" />

      <TeachOverlay v-if="phase === 'teach'" :level="step" :mode="mode" :label="teachLabel" @teach-done="startPlay" />

      <div v-if="phase === 'transition'" class="veil" :key="'tr' + stepIndex">
        <div class="wipe"></div>
        <div class="veil-body">
          <span class="seal-mini">{{ stageLabel }}</span>
          <h2>{{ nextTitle }}</h2>
          <p>{{ nextMeta }}</p>
        </div>
      </div>

      <HUDOverlay
        v-if="phase === 'play' || phase === 'teach'"
        :muted="muted"
        :mode="mode"
        :level-name="step ? (step.segmentTitle || step.name) : ''"
        @toggle-mute="toggleMute"
        @quit="quitToSelect"
        @pause-change="onPauseChange"
      />

      <ClearOverlay v-if="phase === 'clear'" :info="clearInfo" @next="skipClear" />

      <SettleScreen v-if="phase === 'settle'" :stats="stats" @settle-replay="replay" @quit="quitToSelect" />
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount } from 'vue'
import { createScene } from './game/scene.js'
import { buildSequence } from './game/draw.js'
import { composeRun } from './game/run.js'
import { initAudio, switchStyleBGM, stopBGM, setMuted, resetFailStreak } from './game/audio.js'
import { makeKeyboardSource } from './game/input.js'
import { STEP, RULES, STYLE_LABEL } from './game/constants.js'
import { linesFor } from './data/meme.js'
import levels from './data/levels.json'
import { drawScene } from './render/styles.js'
import { drawActors, drawActor } from './render/actor.js'
import { drawParticles } from './game/particles.js'
import { drawHUD } from './render/hud.js'
import SelectScreen from './ui/SelectScreen.vue'
import TeachOverlay from './ui/TeachOverlay.vue'
import HUDOverlay from './ui/HUDOverlay.vue'
import SettleScreen from './ui/SettleScreen.vue'
import ClearOverlay from './ui/ClearOverlay.vue'

const RENDERERS = { drawScene, drawActors, drawParticles, drawHUD }
const HISTORY_KEY = 'twin-shade-history-v2'
let forcedSeq = null

const cv = ref(null)
const phase = ref('select')
const mode = ref('duo')
const muted = ref(false)
const uiPaused = ref(false)
const stepIndex = ref(0)
const teachLabel = ref('')
const scale = ref(1)
const stats = reactive({ time: 0, fails: 0, switches: 0, levels: [], skins: { A: 'doubao', B: 'naiwa' }, mode: 'duo' })
const clearInfo = reactive({
  name: '', family: '', style: 'ink', time: 0, fails: 0, step: 1, total: 5,
  next: '', skins: { A: 'doubao', B: 'naiwa' }, final: false, stage: 1,
})
let clearTimer = 0
let clearLeaving = false
let stepTimers = []

let scene = null
let steps = []
let skins = { A: 'doubao', B: 'naiwa' }
let acc = 0
let last = 0
let raf = 0
let clock = 0
let inputSource = null

const frameStyle = computed(() => ({ transform: `translate(-50%, -50%) scale(${scale.value})` }))
const step = computed(() => (steps[stepIndex.value] ? steps[stepIndex.value].level : null))
const nextTitle = computed(() => {
  const s = steps[stepIndex.value]
  if (!s) return ''
  return s.level.segmentTitle || `${s.level.name}`
})
const nextMeta = computed(() => {
  const s = steps[stepIndex.value]
  if (!s) return ''
  const lv = s.level
  const style = STYLE_LABEL[Array.isArray(lv.artStyle) ? lv.artStyle[0] : lv.artStyle] || ''
  return `${lv.mechanicFamily || ''} · ${style} · ${lv.rhythmRole || ''}`
})
const stageLabel = computed(() => {
  const s = steps[stepIndex.value]
  if (!s) return ''
  if (s.final) return `终章 ${s.seg + 1}`
  return `第 ${s.level.stage} 段`
})

function fit() {
  scale.value = Math.min(window.innerWidth / 1920, window.innerHeight / 1080)
}

// ---------- 一局的流程 ----------
function segmentLevel(seg, i) {
  return {
    ...levels.finalLevel,
    id: 'final',
    artStyle: seg.artStyle,
    segmentTitle: seg.title,
    terrainBlocks: seg.terrainBlocks,
    mechanismParams: seg.mechanismParams,
    spawn: seg.spawn,
    goal: seg.goal,
    worldWidth: seg.worldWidth,
    decor: seg.decor || [],
    richLayer: levels.finalLevel.richLayer,
    failPoseMap: { fall: '湿纸摊平' },
    segIndex: i,
  }
}

function buildSteps() {
  let history = []
  try {
    history = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]')
  } catch (e) {
    history = []
  }
  const seq = forcedSeq || buildSequence(levels.normalLevelPool, { history })
  localStorage.setItem(HISTORY_KEY, JSON.stringify(seq.map((l) => ({ id: l.id, stage: l.stage }))))
  const run = composeRun(seq, levels.finalLevel)
  return run.flatMap((lv) =>
    lv.id === 'final'
      ? lv.segments.map((seg, i) => ({ level: segmentLevel(seg, i), final: true, seg: i, needsTeach: i === 0 }))
      : [{ level: lv, final: false, seg: 0, needsTeach: true }]
  )
}

function onSelect(payload) {
  initAudio()
  resetFailStreak()
  mode.value = payload.mode
  skins = { A: payload.skinA, B: payload.skinB }
  beginRun()
}

function beginRun() {
  steps = buildSteps()
  stepIndex.value = 0
  stats.time = 0
  stats.fails = 0
  stats.switches = 0
  stats.levels = []
  stats.skins = { ...skins }
  stats.mode = mode.value
  prepareStep()
  if (steps[0].needsTeach) phase.value = 'teach'
  else startPlay()
}

function prepareStep() {
  const s = steps[stepIndex.value]
  scene = createScene(s.level, { mode: mode.value, skins })
  scene.onEvent = onSceneEvent
  acc = 0
  resetFailStreak()
  teachLabel.value = linesFor(s.level.id).teach.text
}

function startPlay() {
  if (phase.value === 'play') return
  phase.value = 'play'
  if (scene) scene.enter()
  switchStyleBGM(steps[stepIndex.value].final ? 'final' : scene.style)
}

function onSceneEvent(ev) {
  if (ev.type === 'clear') {
    stats.fails += scene.fails
    stats.switches += scene.switches
    stats.time += scene.time
    stats.levels.push({
      id: scene.level.id,
      name: scene.level.segmentTitle || scene.level.name,
      fails: scene.fails,
      switches: scene.switches,
      time: scene.time,
      style: scene.style,
    })
    const nxt = steps[stepIndex.value + 1]
    Object.assign(clearInfo, {
      name: scene.level.segmentTitle || scene.level.name,
      family: scene.level.mechanicFamily || '',
      style: scene.style,
      time: scene.time,
      fails: scene.fails,
      step: stepIndex.value + 1,
      total: steps.length,
      next: nxt ? (nxt.level.segmentTitle || nxt.level.name) : '查看战报',
      skins: { ...skins },
      final: !!steps[stepIndex.value].final,
      stage: scene.level.stage || 1,
    })
    phase.value = 'clear'
    clearLeaving = false
    clearTimeout(clearTimer)
    clearTimer = window.setTimeout(() => skipClear(), 2600)
  }
}

function skipClear() {
  if (clearLeaving) return
  clearLeaving = true
  clearTimeout(clearTimer)
  advance()
}

function advance() {
  const next = stepIndex.value + 1
  if (next >= steps.length) {
    finishRun()
    return
  }
  stepIndex.value = next
  phase.value = 'transition'
  stepTimers.forEach(clearTimeout)
  stepTimers = [
    window.setTimeout(prepareStep, RULES.transitionTime * 500),
    window.setTimeout(() => {
      if (!steps[stepIndex.value]) return
      if (steps[stepIndex.value].needsTeach) phase.value = 'teach'
      else startPlay()
    }, RULES.transitionTime * 1000),
  ]
}

function finishRun() {
  phase.value = 'settle'
  scene = null
  stopBGM()
}

function replay() {
  initAudio()
  beginRun()
}

function quitToSelect() {
  uiPaused.value = false
  stopBGM()
  stepTimers.forEach(clearTimeout)
  stepTimers = []
  scene = null
  phase.value = 'select'
}

function toggleMute() {
  muted.value = !muted.value
  setMuted(muted.value)
}

function onPauseChange(paused) {
  uiPaused.value = paused
  acc = 0
}

// ---------- 循环 ----------
function frame(now) {
  raf = requestAnimationFrame(frame)
  const dt = Math.min(0.1, (now - last) / 1000)
  last = now
  clock += dt
  const ctx = cv.value.getContext('2d')
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  if (!scene) {
    ctx.fillStyle = '#F1E7D3'
    ctx.fillRect(0, 0, 1920, 1080)
    return
  }
  if (phase.value === 'play' && !uiPaused.value) {
    acc += dt
    let n = 0
    while (acc >= STEP && n < 6) {
      scene.update(STEP)
      acc -= STEP
      n++
    }
    if (scene.state === 'done') advance()
    if (probePending && clock > 0.6) {
      probePending = false
      publishProbe(runProbe(scene))
    }
    if (!scene) return
  }
  if (!scene) return
  scene.hudVisible = phase.value === 'play'
  scene.render(ctx, clock, RENDERERS)
}

// ---------- 验收探针 ----------
let probePending = false
function runProbe(sc) {
  const c = document.createElement('canvas')
  c.width = 1920
  c.height = 1080
  const g = c.getContext('2d')
  sc.render(g, 1.0, RENDERERS)
  const data = g.getImageData(0, 0, 1920, 1080).data
  const counts = new Map()
  for (let i = 0; i < data.length; i += 4 * 9) {
    if (data[i + 3] < 200) continue
    const key = hex(data[i], data[i + 1], data[i + 2])
    counts.set(key, (counts.get(key) || 0) + 1)
  }
  let bg = '#000000'
  let best = -1
  for (const [k, v] of counts) if (v > best) (best = v), (bg = k)
  return { id: sc.level.id, seg: sc.level.segmentTitle || '', style: sc.style, bg, actorA: actorHash(sc, 'A'), actorB: actorHash(sc, 'B'), poseB: poseInfo(sc.actor('B')), poseA: poseInfo(sc.actor('A')) }
}

function poseInfo(a) {
  return { x: +a.x.toFixed(3), y: +a.y.toFixed(3), facing: a.facing, crouch: a.crouch, onGround: a.onGround, vx: +a.vx.toFixed(2), state: a.state, walkPhase: +a.walkPhase.toFixed(3), pushing: !!a.pushing }
}

const PROBE_X = 960
const PROBE_Y = 540
function actorHash(sc, id) {
  const a = sc.actor(id)
  const c = document.createElement('canvas')
  c.width = 1920
  c.height = 1080
  const g = c.getContext('2d')
  const saved = { x: a.x, y: a.y }
  a.x = PROBE_X
  a.y = PROBE_Y
  drawActor(g, a, 1.0, null)
  a.x = saved.x
  a.y = saved.y
  const d = g.getImageData(PROBE_X - 140, PROBE_Y - 280, 280, 320).data
  let h = 2166136261
  let pixels = 0
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue
    pixels++
    h ^= d[i] + d[i + 1] * 256 + d[i + 2] * 65536 + d[i + 3] * 16777216
    h = Math.imul(h, 16777619)
  }
  return { hash: (h >>> 0).toString(16), pixels }
}

function publishProbe(obj) {
  let el = document.getElementById('probe')
  if (!el) {
    el = document.createElement('pre')
    el.id = 'probe'
    el.style.display = 'none'
    document.body.appendChild(el)
  }
  el.textContent = 'PROBE:' + JSON.stringify(obj)
}

function hex(r, g, b) {
  return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()
}

function onAction(action, charId, down) {
  if (down) initAudio()
  if (uiPaused.value) return
  if (phase.value === 'clear') {
    if (down) skipClear()
    return
  }
  if (phase.value === 'teach' && down) {
    startPlay()
    return
  }
  if (phase.value === 'play' && scene) {
    scene.handleAction(action, charId, down)
    // 单人切人时把“此刻真正按住的键”交给新角色；旧角色的输入保留给推挤机关
    if (action === 'switch' && down && scene.mode === 'solo') {
      const a = inputSource.held('A')
      const b = inputSource.held('B')
      const to = scene.input[scene.active]
      to.left = a.left || b.left
      to.right = a.right || b.right
      to.crouch = a.crouch || b.crouch
    }
  }
}

onMounted(() => {
  fit()
  window.addEventListener('resize', fit)
  inputSource = makeKeyboardSource(window)
  inputSource.attach()
  inputSource.onAction(onAction)
  last = performance.now()
  raf = requestAnimationFrame(frame)
  const q = new URLSearchParams(window.location.search)
  const dbg = q.get('debug')
  if (dbg) enterDebug(dbg, q)
  if (q.get('e2e')) {
    if (q.get('seq')) forcedSeq = q.get('seq').split(',').map((id) => levels.normalLevelPool.find((l) => l.id === id)).filter(Boolean)
    window.__twin = {
      snapshot() {
        const sc = scene
        if (!sc) return { phase: phase.value, scene: null, mode: mode.value }
        const m = sc.mech
        return {
          phase: phase.value, mode: mode.value, id: sc.level.id, seg: sc.level.segmentTitle || '', kind: m.kind, state: sc.state,
          time: sc.time, fails: sc.fails, switches: sc.switches, active: sc.active,
          camX: +sc.camX.toFixed(1), worldW: sc.worldW,
          A: actorInfo(sc.actor('A')), B: actorInfo(sc.actor('B')),
          mech: {
            open: m.open, tied: m.tied, latched: m.latched, fired: m.fired, count: m.count, raised: m.raised, L: m.L, R: m.R,
            ball: m.ball ? { x: m.ball.x, t: m.ball.t } : null, endX: m.endX, endY: m.endY, theta: m.theta, thetaDot: m.thetaDot,
            confirmed: m.confirmed ? m.confirmed.size : 0,
          },
        }
      },
      stats() {
        return JSON.parse(JSON.stringify(stats))
      },
      // 验收专用：整体挪动角色，用来检查长关卡相机与远端画面
      warp(dx, y) {
        if (!scene) return
        for (const a of scene.actors) {
          a.x = Math.max(48, Math.min(scene.worldW - 48, a.x + dx))
          if (typeof y === 'number') a.y = y
          a.safe = { x: a.x, y: a.y }
        }
      },
    }
  }
})

function actorInfo(a) {
  return { x: a.x, y: a.y, state: a.state, onGround: a.onGround, holdingAnchor: a.holdingAnchor, carry: a.carry.length, blocked: !!a.blocked, facing: a.facing }
}

function enterDebug(dbg, q) {
  if (dbg === 'select') return
  if (dbg === 'clear') {
    skins = { A: q.get('a') || 'doubao', B: q.get('b') || 'niawa' }
    Object.assign(clearInfo, {
      name: '墨桥低昂', family: '配重桥', style: 'ink', time: 42.4, fails: 0, step: 1, total: 7,
      next: '一声令下', skins: { ...skins }, final: false, stage: 1,
    })
    phase.value = 'clear'
    return
  }
  if (dbg === 'settle') {
    stats.time = 372
    stats.fails = 4
    stats.switches = 12
    stats.mode = 'duo'
    stats.levels = [
      { id: '01', name: '墨桥低昂', fails: 0, switches: 0, time: 42, style: 'ink' },
      { id: '05', name: '甩袖过江', fails: 2, switches: 0, time: 63, style: 'ink' },
      { id: '09', name: '传灯录', fails: 1, switches: 0, time: 58, style: 'pixel' },
      { id: '12', name: '墨滴成河', fails: 1, switches: 0, time: 71, style: 'pixel' },
      { id: 'final', name: '墨海归宗 · 最终关', fails: 0, switches: 0, time: 138, style: 'ink' },
    ]
    phase.value = 'settle'
    return
  }
  mode.value = q.get('mode') === 'solo' ? 'solo' : 'duo'
  skins = { A: q.get('a') || 'doubao', B: q.get('b') || 'naiwa' }
  stats.skins = { ...skins }
  const all = dbg === 'final' ? levels.finalLevel.segments.map((seg, i) => ({ level: segmentLevel(seg, i), final: true, seg: i, needsTeach: false })) : []
  if (dbg !== 'final') {
    const lv = levels.normalLevelPool.find((l) => l.id === dbg) || levels.normalLevelPool[0]
    all.push({ level: lv, final: false, seg: 0, needsTeach: false })
  }
  steps = all
  stepIndex.value = Math.min(steps.length - 1, Number(q.get('seg') || 0))
  prepareStep()
  probePending = !!q.get('probe')
  if (q.get('teach')) phase.value = 'teach'
  else startPlay()
  if (probePending) setTimeout(() => probePending && ((probePending = false), publishProbe(runProbe(scene))), 1500)
}

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  clearTimeout(clearTimer)
  stepTimers.forEach(clearTimeout)
  stepTimers = []
  window.removeEventListener('resize', fit)
  if (inputSource) inputSource.detach()
  stopBGM()
})
</script>

<style>
:root {
  --paper: #F1E7D3;
  --paper-2: #F8F1E2;
  --paper-3: #E4D6BB;
  --ink: #15120E;
  --ink-2: #2C2620;
  --grey: #7C7468;
  --mist: #A7B3AC;
  --seal: #B03A2C;
  --seal-2: #8C2A1F;
  --jade: #4E6E5A;
  --gold: #B98C3E;
  --serif: "Noto Serif CJK SC", "Source Han Serif SC", "Songti SC", "STZhongsong", "STSong", "SimSun", serif;
  --latin: Georgia, "Times New Roman", serif;
}
* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; background: #141210; overflow: hidden; }
body {
  font-family: var(--serif);
  color: var(--ink);
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
.stage {
  position: fixed; inset: 0;
  background:
    radial-gradient(1200px 700px at 18% 0%, rgba(176,58,44,.10), transparent 62%),
    radial-gradient(900px 600px at 90% 20%, rgba(78,110,90,.10), transparent 62%),
    linear-gradient(180deg, #1E1B16, #141210 60%);
}
.frame {
  position: absolute; left: 50%; top: 50%; width: 1920px; height: 1080px; transform-origin: center;
  box-shadow: 0 40px 100px rgba(0,0,0,.6), 0 0 0 1px rgba(241,231,211,.12);
  background: var(--paper); overflow: hidden;
}
canvas.game { position: absolute; inset: 0; width: 1920px; height: 1080px; display: block; }

.btn {
  font-family: var(--serif);
  font-size: 22px;
  color: var(--paper-2);
  background: var(--ink);
  border: 1px solid var(--ink);
  border-radius: 2px;
  padding: 14px 34px;
  cursor: pointer;
  letter-spacing: .24em;
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1), background 220ms, color 220ms;
}
.btn:hover { transform: translateY(-2px); background: #241F19; }
.btn:active { transform: translateY(0); }
.btn.ghost { background: transparent; color: var(--ink); border-color: rgba(21,18,14,.4); }
.btn.ghost:hover { background: rgba(21,18,14,.05); }
.btn.small { font-size: 16px; padding: 9px 20px; letter-spacing: .18em; }

.veil { position: absolute; inset: 0; z-index: 30; pointer-events: none; overflow: hidden; }
.veil .wipe {
  position: absolute; inset: -10%;
  background:
    radial-gradient(120% 90% at 50% 10%, #FBF5E8 0%, #F1E7D3 55%, #E7DAC1 100%);
  clip-path: circle(0% at 50% 50%);
  animation: inkWipe .5s cubic-bezier(.22,1,.36,1);
}
@keyframes inkWipe {
  0% { clip-path: circle(0% at 50% 50%); }
  60% { clip-path: circle(72% at 50% 50%); }
  100% { clip-path: circle(80% at 50% 50%); }
}
.veil-body {
  position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px;
  animation: veilIn .5s cubic-bezier(.22,1,.36,1);
}
@keyframes veilIn { from { transform: translateY(18px); } to { transform: none; } }
.veil-body h2 { margin: 0; font-size: 96px; letter-spacing: .26em; font-weight: 700; text-indent: .26em; }
.veil-body p { margin: 0; font-size: 15px; letter-spacing: .32em; color: var(--grey); }
.seal-mini {
  display: inline-grid; place-items: center; padding: 7px 12px; background: var(--seal); color: var(--paper-2);
  font-size: 15px; letter-spacing: .16em; border-radius: 2px; transform: rotate(-3deg);
}
</style>

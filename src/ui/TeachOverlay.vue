<template>
  <div class="teach" @click="skip">
    <div class="scroll">
      <div class="rail">
        <span class="idx">{{ level.stage ? `STAGE 0${level.stage} / LEVEL ${level.id}` : 'FINAL STAGE' }}</span>
        <h2>{{ level.segmentTitle || level.name }}</h2>
        <span class="seal">{{ level.mechanicFamily }}</span>
      </div>
      <div class="body">
        <div class="tag">
          <b>机制</b>
          <span>{{ coopLabel }}</span>
          <span class="right">{{ styleLabel }}</span>
        </div>
        <div class="fig" v-html="figure"></div>
        <p class="rule">{{ rule }}</p>
        <p class="hint">{{ caption }}</p>
        <div class="foot">
          <span v-if="mode === 'solo'">{{ soloText }}</span>
          <span class="skip">任意键跳过 →</span>
        </div>
      </div>
      <span class="timer" :style="{ transform: `scaleX(${left})` }"></span>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import { RULES, STYLE_LABEL } from '../game/constants.js'
import { linesFor } from '../data/meme.js'

const props = defineProps({ level: Object, mode: String, label: String })
const emit = defineEmits(['teach-done'])
const left = ref(1)
let started = 0
let raf = 0

const rule = computed(() => props.label || linesFor(props.level.id).teach.text)
const caption = computed(() => linesFor(props.level.id).caption.text)
const styleLabel = computed(() => STYLE_LABEL[Array.isArray(props.level.artStyle) ? props.level.artStyle[0] : props.level.artStyle] || '')
const coopLabel = computed(() => ({ relay: '接力协作', sync: '同步协作', parallel: '并行协作' }[props.level.coopType] || '双人协作'))
const soloText = computed(() => `单人 · ${(props.level.soloPath || []).slice(0, 3).join(' → ')}`)

const INK = '#15120E'
const SEAL = '#B03A2C'
const GREY = '#7C7468'
const BG = '#F8F1E2'

const FIGURES = {
  seesaw: `
    <ellipse cx="360" cy="286" rx="300" ry="18" fill="${INK}" opacity=".08"/>
    <rect x="60" y="196" width="210" height="40" rx="4" fill="${INK}" opacity=".82"/>
    <rect x="450" y="196" width="210" height="40" rx="4" fill="${INK}" opacity=".82"/>
    <path d="M270 206 L450 158" stroke="${INK}" stroke-width="16" stroke-linecap="round"/>
    <circle cx="450" cy="160" r="8" fill="${SEAL}"/>
    <circle cx="230" cy="120" r="44" fill="${INK}"/>
    <path d="M206 96 L184 52 M254 96 L276 52" stroke="${GREY}" stroke-width="9" stroke-linecap="round"/>
    <circle cx="214" cy="116" r="4" fill="${BG}"/><circle cx="246" cy="116" r="4" fill="${BG}"/>
    <rect x="70" y="150" width="90" height="26" rx="13" fill="${SEAL}" opacity=".85"/>
    <text x="360" y="308" text-anchor="middle" font-size="18" fill="${GREY}">重的一头低 · 轻的一头高</text>`,
  syncDoor: `
    <ellipse cx="360" cy="286" rx="300" ry="18" fill="${INK}" opacity=".08"/>
    <rect x="40" y="200" width="640" height="36" rx="4" fill="${INK}" opacity=".8"/>
    <rect x="92" y="176" width="130" height="24" rx="12" fill="${SEAL}"/>
    <rect x="498" y="176" width="130" height="24" rx="12" fill="${SEAL}"/>
    <rect x="330" y="72" width="60" height="164" fill="${INK}" opacity=".85" rx="4"/>
    <path d="M360 60 L360 40" stroke="${GREY}" stroke-width="3"/>
    <circle cx="360" cy="34" r="10" fill="${SEAL}"/>
    <path d="M157 160 Q250 120 360 150 T563 160" stroke="${SEAL}" stroke-width="2" fill="none" stroke-dasharray="6 7"/>
    <text x="157" y="150" text-anchor="middle" font-size="16" fill="${GREY}">0.8s</text>
    <text x="360" y="308" text-anchor="middle" font-size="18" fill="${GREY}">两块板一起踩，门才开</text>`,
  morph: `
    <ellipse cx="360" cy="286" rx="300" ry="18" fill="${INK}" opacity=".08"/>
    <rect x="0" y="210" width="250" height="60" fill="${INK}" opacity=".82"/>
    <rect x="470" y="210" width="250" height="60" fill="${INK}" opacity=".82"/>
    <rect x="250" y="250" width="220" height="24" rx="4" fill="${SEAL}" opacity=".9"/>
    <circle cx="360" cy="238" r="7" fill="${BG}"/>
    <path d="M300 190 Q360 150 420 190" stroke="${INK}" stroke-width="4" fill="none"/>
    <rect x="300" y="130" width="120" height="60" rx="8" fill="none" stroke="${INK}" stroke-width="3" stroke-dasharray="7 6"/>
    <text x="360" y="308" text-anchor="middle" font-size="18" fill="${GREY}">按互动，化作桥板</text>`,
  carry: `
    <ellipse cx="360" cy="286" rx="300" ry="18" fill="${INK}" opacity=".08"/>
    <rect x="40" y="230" width="640" height="26" rx="13" fill="${INK}" opacity=".35"/>
    <rect x="250" y="140" width="220" height="90" rx="6" fill="${SEAL}" opacity=".18" stroke="${SEAL}" stroke-width="3"/>
    <path d="M300 140 L300 104 M420 140 L420 104" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
    <circle cx="300" cy="96" r="10" fill="${INK}"/><circle cx="420" cy="96" r="10" fill="${INK}"/>
    <rect x="120" y="206" width="100" height="22" rx="11" fill="${INK}" opacity=".7"/>
    <text x="170" y="200" text-anchor="middle" font-size="16" fill="${GREY}">配重</text>
    <text x="360" y="308" text-anchor="middle" font-size="18" fill="${GREY}">一人扛箱 · 一人压住配重</text>`,
  rope: `
    <ellipse cx="360" cy="286" rx="300" ry="18" fill="${INK}" opacity=".08"/>
    <rect x="0" y="220" width="180" height="60" fill="${INK}" opacity=".82"/>
    <rect x="540" y="220" width="180" height="60" fill="${INK}" opacity=".82"/>
    <path d="M360 20 L360 84" stroke="${INK}" stroke-width="8"/>
    <path d="M360 84 Q300 180 244 232" stroke="${INK}" stroke-width="4" fill="none"/>
    <path d="M300 210 Q240 230 186 200" stroke="${SEAL}" stroke-width="2" fill="none" stroke-dasharray="6 7"/>
    <circle cx="244" cy="232" r="10" fill="${SEAL}"/>
    <circle cx="360" cy="84" r="8" fill="${INK}"/>
    <text x="360" y="308" text-anchor="middle" font-size="18" fill="${GREY}">一人抓锚 · 一人摆荡过江</text>`,
  merge: `
    <ellipse cx="360" cy="286" rx="300" ry="18" fill="${INK}" opacity=".08"/>
    <rect x="0" y="240" width="720" height="26" fill="${INK}" opacity=".2"/>
    <circle cx="300" cy="200" r="56" fill="${SEAL}" opacity=".85"/>
    <circle cx="420" cy="200" r="56" fill="${INK}" opacity=".85"/>
    <circle cx="360" cy="176" r="10" fill="${BG}"/><circle cx="386" cy="176" r="10" fill="${BG}"/>
    <path d="M336 204 Q360 218 384 204" stroke="${BG}" stroke-width="3" fill="none"/>
    <path d="M160 240 l18 -26 l18 26 M220 240 l18 -26 l18 26 M260 240 l18 -26 l18 26 M440 240 l18 -26 l18 26 M480 240 l18 -26 l18 26" stroke="${INK}" stroke-width="3" fill="none"/>
    <text x="360" y="308" text-anchor="middle" font-size="18" fill="${GREY}">贴在一起按互动，合体滚过尖刺</text>`,
  ghost: `
    <ellipse cx="360" cy="286" rx="300" ry="18" fill="${INK}" opacity=".08"/>
    <rect x="0" y="230" width="160" height="56" fill="${INK}" opacity=".82"/>
    <rect x="560" y="230" width="160" height="56" fill="${INK}" opacity=".82"/>
    <rect x="210" y="190" width="90" height="16" rx="2" fill="${INK}" opacity=".8"/>
    <rect x="350" y="150" width="90" height="16" rx="2" fill="${INK}" opacity=".18" stroke="${SEAL}" stroke-width="2" stroke-dasharray="6 5"/>
    <rect x="470" y="200" width="90" height="16" rx="2" fill="${INK}" opacity=".8"/>
    <circle cx="250" cy="160" r="18" fill="${INK}"/>
    <path d="M238 148 l-6 -10 M262 148 l6 -10" stroke="${INK}" stroke-width="3"/>
    <text x="360" y="308" text-anchor="middle" font-size="18" fill="${GREY}">影二读影 · 影一按影走</text>`,
  teleport: `
    <ellipse cx="360" cy="286" rx="300" ry="18" fill="${INK}" opacity=".08"/>
    <rect x="0" y="240" width="330" height="50" fill="${INK}" opacity=".82"/>
    <rect x="430" y="140" width="290" height="40" fill="${INK}" opacity=".82"/>
    <rect x="70" y="218" width="90" height="22" rx="11" fill="${SEAL}"/>
    <rect x="250" y="150" width="64" height="96" fill="none" stroke="${INK}" stroke-width="4"/>
    <circle cx="282" cy="196" r="16" fill="${SEAL}" opacity=".3"/>
    <circle cx="282" cy="196" r="7" fill="${SEAL}"/>
    <path d="M300 230 Q420 120 500 140" stroke="${SEAL}" stroke-width="2" fill="none" stroke-dasharray="6 6"/>
    <text x="360" y="308" text-anchor="middle" font-size="18" fill="${GREY}">一人留守 · 一人传送到高台</text>`,
  push: `
    <ellipse cx="360" cy="286" rx="300" ry="18" fill="${INK}" opacity=".08"/>
    <rect x="0" y="234" width="720" height="20" fill="${INK}" opacity=".25"/>
    <rect x="70" y="216" width="110" height="18" rx="9" fill="${INK}" opacity=".7"/>
    <rect x="540" y="216" width="110" height="18" rx="9" fill="${INK}" opacity=".7"/>
    <rect x="290" y="150" width="140" height="66" rx="33" fill="${SEAL}" opacity=".85"/>
    <path d="M180 200 L260 200 M540 200 L460 200" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>
    <rect x="180" y="176" width="60" height="10" fill="${INK}"/>
    <rect x="480" y="176" width="60" height="10" fill="${INK}"/>
    <text x="360" y="308" text-anchor="middle" font-size="18" fill="${GREY}">两边力气要齐，墨木才撞门</text>`,
  drops: `
    <ellipse cx="360" cy="286" rx="300" ry="18" fill="${INK}" opacity=".08"/>
    <rect x="0" y="234" width="260" height="56" fill="${INK}" opacity=".82"/>
    <rect x="460" y="234" width="260" height="56" fill="${INK}" opacity=".82"/>
    <path d="M260 260 Q360 200 460 260" stroke="${SEAL}" stroke-width="2" fill="none" stroke-dasharray="6 6"/>
    <ellipse cx="360" cy="248" rx="46" ry="12" fill="${SEAL}" opacity=".3"/>
    <circle cx="200" cy="200" r="11" fill="${INK}"/><circle cx="240" cy="180" r="11" fill="${INK}"/>
    <circle cx="500" cy="200" r="11" fill="${INK}"/><circle cx="540" cy="180" r="11" fill="${INK}"/>
    <text x="360" y="308" text-anchor="middle" font-size="18" fill="${GREY}">收墨滴 · 抛进对岸的池子</text>`,
  rhythm: `
    <ellipse cx="360" cy="286" rx="300" ry="18" fill="${INK}" opacity=".08"/>
    <rect x="0" y="230" width="140" height="56" fill="${INK}" opacity=".82"/>
    <rect x="580" y="230" width="140" height="56" fill="${INK}" opacity=".82"/>
    <rect x="180" y="196" width="90" height="18" rx="9" fill="${INK}" opacity=".8"/>
    <rect x="320" y="164" width="90" height="18" rx="9" fill="${INK}" opacity=".8"/>
    <rect x="460" y="196" width="90" height="18" rx="9" fill="${INK}" opacity=".8"/>
    <path d="M240 150 Q360 120 490 150" stroke="${SEAL}" stroke-width="2" fill="none" stroke-dasharray="5 6"/>
    <circle cx="360" cy="128" r="14" fill="${SEAL}"/>
    <text x="360" y="308" text-anchor="middle" font-size="18" fill="${GREY}">踩着鼓点起跳 · 跳得更高</text>`,
  lift: `
    <ellipse cx="360" cy="286" rx="300" ry="18" fill="${INK}" opacity=".08"/>
    <rect x="0" y="240" width="240" height="50" fill="${INK}" opacity=".82"/>
    <rect x="500" y="140" width="220" height="36" fill="${INK}" opacity=".82"/>
    <rect x="80" y="218" width="100" height="22" rx="11" fill="${SEAL}"/>
    <path d="M130 214 Q300 120 560 160" stroke="${GREY}" stroke-width="3" fill="none"/>
    <rect x="330" y="170" width="120" height="18" rx="4" fill="${INK}" opacity=".8"/>
    <path d="M350 188 L350 240 M430 188 L430 240" stroke="${INK}" stroke-width="3" opacity=".5"/>
    <rect x="330" y="36" width="30" height="14" fill="${SEAL}"/>
    <text x="360" y="308" text-anchor="middle" font-size="18" fill="${GREY}">踩住拉绳升吊台 · 到顶插销</text>`,
}

const figure = computed(() => {
  const kind = props.level.mechanismParams && props.level.mechanismParams.kind
  return `<svg viewBox="0 0 720 320" width="720" height="320">${FIGURES[kind] || FIGURES.seesaw}</svg>`
})

function tick(now) {
  const k = 1 - (now - started) / (RULES.teachTime * 1000)
  left.value = Math.max(0, k)
  if (k <= 0) return done()
  raf = requestAnimationFrame(tick)
}
function done() {
  cancelAnimationFrame(raf)
  emit('teach-done')
}
function skip() {
  done()
}
onMounted(() => {
  started = performance.now()
  raf = requestAnimationFrame(tick)
})
onBeforeUnmount(() => cancelAnimationFrame(raf))
</script>

<style scoped>
.teach {
  position: absolute; inset: 0; z-index: 35; display: grid; place-items: center; cursor: pointer;
  background: rgba(241,231,211,.9);
}
.teach::after {
  content: ""; position: absolute; inset: 0; pointer-events: none;
  box-shadow: inset 0 0 180px rgba(60,40,20,.18);
}
.scroll {
  position: relative; width: 1420px; background: var(--paper-2); display: grid; grid-template-columns: 300px 1fr;
  box-shadow: 0 40px 90px rgba(30,20,10,.28);
  animation: sheetIn 460ms cubic-bezier(.22,1,.36,1);
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='260' height='260'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='260' height='260' filter='url(%23n)' opacity='0.1'/></svg>");
}
@keyframes sheetIn {
  from { transform: translateY(18px); }
  to { transform: none; }
}
.scroll::before, .scroll::after {
  content: ""; position: absolute; top: -10px; bottom: -10px; width: 14px;
  background: linear-gradient(90deg, #D8C8A8, #EFE3C8 40%, #D8C8A8);
}
.scroll::before { left: -26px; }
.scroll::after { right: -26px; }
.rail { border-right: 1px solid rgba(21,18,14,.22); padding: 52px 34px; display: flex; flex-direction: column; gap: 20px; }
.idx { font-family: var(--latin); font-size: 11px; letter-spacing: .3em; color: var(--seal); }
.rail h2 { margin: 0; writing-mode: vertical-rl; font-size: 78px; letter-spacing: .16em; line-height: 1.1; font-weight: 700; }
.seal {
  align-self: flex-start; margin-top: auto; display: inline-grid; place-items: center;
  padding: 8px 10px; background: var(--seal); color: var(--paper-2); font-size: 17px;
  line-height: 1.2; letter-spacing: .12em; border-radius: 2px; transform: rotate(-3deg);
  box-shadow: inset 0 0 0 2px rgba(248,241,226,.5);
}
.body { padding: 46px 58px 40px; display: flex; flex-direction: column; min-height: 640px; }
.tag { display: flex; gap: 12px; font-size: 12px; letter-spacing: .2em; color: var(--grey); }
.tag b { color: var(--seal); font-weight: 600; }
.tag .right { margin-left: auto; }
.fig { flex: 1; display: grid; place-items: center; padding: 6px 0; }
.rule { margin: 0 0 8px; font-size: 40px; letter-spacing: .12em; font-weight: 700; }
.hint { margin: 0; font-size: 16px; color: var(--grey); letter-spacing: .08em; line-height: 1.8; }
.foot {
  display: flex; justify-content: space-between; align-items: flex-end; gap: 24px;
  margin-top: 18px; border-top: 1px solid rgba(21,18,14,.18); padding-top: 14px;
  font-size: 12px; color: var(--grey); letter-spacing: .12em;
}
.skip { color: var(--ink-2); }
.timer { position: absolute; left: 0; bottom: 0; height: 3px; width: 100%; background: var(--seal); transform-origin: left; }
</style>

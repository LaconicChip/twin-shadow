<template>
  <div class="settle">
    <div class="grain"></div>
    <svg class="mount" viewBox="0 0 1200 500" aria-hidden="true">
      <path d="M0 500 L260 240 L520 500 Z" fill="#15120E" opacity="0.05" />
      <path d="M320 500 L640 180 L980 500 Z" fill="#15120E" opacity="0.07" />
      <path d="M760 500 L1000 280 L1200 500 Z" fill="#15120E" opacity="0.04" />
    </svg>

    <div class="book">
      <div class="head">
        <div>
          <p class="kick">THE END OF THIS RUN</p>
          <h2>此局已毕</h2>
          <p class="sub">墨海归宗，两个人一起走到了最后。</p>
        </div>
        <div class="duo">
          <canvas ref="ca" width="120" height="150"></canvas>
          <canvas ref="cb" width="120" height="150"></canvas>
        </div>
      </div>

      <dl class="nums">
        <div><dt>总用时</dt><dd>{{ minutes }}<small> 分 </small>{{ seconds }}<small> 秒</small></dd></div>
        <div><dt>失败定格</dt><dd>{{ stats.fails }}<small> 次</small></dd></div>
        <div><dt>模式</dt><dd class="mode">{{ stats.mode === 'duo' ? '双人同屏' : `单人 · 切换 ${stats.switches} 次` }}</dd></div>
      </dl>

      <ol class="route">
        <li v-for="(lv, i) in stats.levels" :key="i">
          <span class="dot" :style="{ background: STYLE_COLOR[lv.style] || '#7C7468' }"></span>
          <span class="nm">{{ lv.name }}</span>
          <span class="meta">{{ lv.time.toFixed(0) }}s<template v-if="lv.fails"> / {{ lv.fails }} FAIL</template><template v-if="stats.mode === 'solo'"> / {{ lv.switches }} TAB</template></span>
        </li>
      </ol>

      <div class="row">
        <div class="egg-wrap">
          <button class="egg" type="button" @click="eggClap">彩蛋 · 敷衍拍手</button>
          <span v-if="eggLine" class="egg-line">{{ eggLine }}</span>
          <span class="hands" v-if="clap"><i></i><i></i></span>
        </div>
        <div class="acts">
          <button class="ghost" type="button" @click="$emit('quit')">回选人</button>
          <button class="pri" type="button" @click="$emit('settle-replay')">再来一局</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { playMotif, initAudio } from '../game/audio.js'
import { drawPortrait } from '../render/sprites.js'
import { STYLE_COLOR } from '../game/constants.js'

const props = defineProps({ stats: Object })
defineEmits(['settle-replay', 'quit'])
const clap = ref(false)
const eggLine = ref('')
const ca = ref(null)
const cb = ref(null)
let raf = 0

const minutes = computed(() => Math.floor(props.stats.time / 60))
const seconds = computed(() => Math.round(props.stats.time % 60))

function drawDuo() {
  const a = ca.value
  const b = cb.value
  if (!a || !b) return
  const t = performance.now() / 1000
  for (const [el, id] of [[a, props.stats.skins?.A || 'doubao'], [b, props.stats.skins?.B || 'naiwa']]) {
    const ctx = el.getContext('2d')
    ctx.clearRect(0, 0, el.width, el.height)
    drawPortrait(ctx, id, el.width / 2, el.height * 0.98, el.height * 0.92, t)
  }
}

function loop() {
  raf = requestAnimationFrame(loop)
  drawDuo()
}

function eggClap() {
  initAudio()
  clap.value = false
  eggLine.value = ''
  requestAnimationFrame(() => {
    clap.value = true
    eggLine.value = '夯爆了'
  })
  playMotif('沈腾鼓掌')
  playMotif('夯爆了')
  setTimeout(() => {
    clap.value = false
  }, 1600)
}

onMounted(() => {
  raf = requestAnimationFrame(loop)
})
onBeforeUnmount(() => cancelAnimationFrame(raf))
</script>

<style scoped>
.settle {
  position: absolute; inset: 0; z-index: 40; display: grid; place-items: center; overflow: hidden;
  background: radial-gradient(120% 90% at 50% 8%, #FBF5E8 0%, #F1E7D3 55%, #E7DAC1 100%);
}
.settle::after {
  content: ""; position: absolute; inset: 0; pointer-events: none;
  box-shadow: inset 0 0 220px rgba(60,40,20,.18), inset 0 0 0 1px rgba(26,25,24,.08);
}
.grain {
  position: absolute; inset: 0; opacity: .5; mix-blend-mode: multiply;
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='260' height='260'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='260' height='260' filter='url(%23n)' opacity='0.14'/></svg>");
}
.mount { position: absolute; bottom: 0; left: 50%; transform: translateX(-50%); width: 1200px; opacity: .9; }

.book {
  position: relative; width: 1280px; background: var(--paper-2); padding: 56px 72px 50px;
  box-shadow: 0 34px 80px rgba(30,20,10,.22);
  animation: bookIn 560ms cubic-bezier(.22,1,.36,1);
}
@keyframes bookIn { from { transform: translateY(22px); } to { transform: none; } }
.book::before { content: ""; position: absolute; inset: 14px; border: 1px solid rgba(26,25,24,.18); pointer-events: none; }
.head { display: flex; justify-content: space-between; align-items: flex-start; gap: 30px; }
.kick { margin: 0; font-family: var(--latin); font-size: 11px; letter-spacing: .4em; color: var(--seal); }
h2 { margin: 12px 0 4px; font-size: 62px; letter-spacing: .18em; font-weight: 700; }
.sub { margin: 0 0 28px; font-size: 14px; color: var(--grey); letter-spacing: .16em; }
.duo { display: flex; gap: 4px; margin-top: -8px; }
.duo canvas { width: 120px; height: 150px; }

.nums { display: grid; grid-template-columns: repeat(3, 1fr); border-top: 1px solid rgba(26,25,24,.28); border-bottom: 1px solid rgba(26,25,24,.28); }
.nums div { padding: 16px 0; display: grid; gap: 5px; }
.nums dt { font-size: 11px; letter-spacing: .28em; color: var(--grey); }
.nums dd { margin: 0; font-size: 36px; font-family: var(--latin); letter-spacing: .04em; }
.nums dd small { font-family: var(--serif); font-size: 13px; letter-spacing: .12em; color: var(--grey); }
.nums dd.mode { font-family: var(--serif); font-size: 26px; letter-spacing: .14em; }

.route { list-style: none; padding: 0; margin: 22px 0 22px; display: grid; gap: 0; }
.route li { display: grid; grid-template-columns: 22px 1fr auto; align-items: center; gap: 12px; padding: 8px 4px; border-bottom: 1px dashed rgba(26,25,24,.13); font-size: 17px; letter-spacing: .08em; }
.route .dot { width: 8px; height: 8px; border-radius: 50%; }
.route .meta { font-family: var(--latin); font-size: 11px; color: var(--grey); letter-spacing: .1em; }

.row { display: flex; align-items: center; justify-content: space-between; gap: 24px; }
.egg-wrap { display: flex; align-items: center; gap: 18px; min-height: 46px; }
.egg { font-size: 11px; letter-spacing: .16em; color: var(--grey); border: 1px solid rgba(26,25,24,.22); padding: 8px 16px; background: transparent; font-family: var(--serif); cursor: pointer; transition: .2s; }
.egg:hover { color: var(--ink); border-color: rgba(26,25,24,.5); }
.egg-line { font-size: 24px; font-weight: 700; color: var(--seal); letter-spacing: .14em; }
.hands { position: relative; width: 54px; height: 26px; }
.hands i { position: absolute; top: 4px; width: 18px; height: 18px; border-radius: 50%; background: var(--seal); animation: clap .5s ease-in-out 3; }
.hands i:first-child { left: 0; }
.hands i:last-child { right: 0; animation-direction: alternate-reverse; }
@keyframes clap { from { transform: translateX(0); } to { transform: translateX(16px); } }

.acts { display: flex; gap: 10px; }
.acts button { font-family: var(--serif); font-size: 16px; letter-spacing: .24em; padding: 13px 28px; cursor: pointer; border: 1px solid var(--ink); background: transparent; transition: .2s; }
.acts button:hover { transform: translateY(-2px); }
.acts button.pri { background: var(--ink); color: var(--paper-2); }
.acts button.pri:hover { background: #2B241D; }
</style>

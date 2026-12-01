<template>
  <div class="clear" @click="$emit('next')">
    <svg class="splash" viewBox="0 0 1200 760" aria-hidden="true">
      <g class="blob b1"><ellipse cx="360" cy="420" rx="260" ry="180" fill="#2E241B" opacity="0.22" /></g>
      <g class="blob b2"><ellipse cx="880" cy="330" rx="220" ry="150" fill="#B03A2C" opacity="0.18" /></g>
      <g class="blob b3"><ellipse cx="660" cy="510" rx="300" ry="120" fill="#2E241B" opacity="0.16" /></g>
      <g class="specks" fill="#15120E" opacity="0.35">
        <circle cx="230" cy="300" r="7" /><circle cx="300" cy="250" r="4" /><circle cx="940" cy="470" r="6" />
        <circle cx="1010" cy="410" r="3" /><circle cx="180" cy="500" r="3" /><circle cx="1050" cy="230" r="4" />
      </g>
    </svg>

    <div class="scroll">
      <div class="rail">
        <span class="idx">CLEAR</span>
        <h2>过关</h2>
        <span class="rail-note">{{ info.final ? '终章' : `第 ${info.stage || ''} 段` }}</span>
      </div>
      <div class="body">
        <div class="head">
          <div>
            <p class="kick">LEVEL CLEAR</p>
            <h3>{{ info.name }}</h3>
            <p class="meta">{{ info.family }} · {{ styleLabel }}</p>
          </div>
          <div class="dots">
            <i v-for="i in info.total" :key="i" :class="{ done: i < info.step, now: i === info.step }"></i>
          </div>
        </div>

        <div class="stats">
          <div><span>用时</span><b>{{ timeText }}</b></div>
          <div><span>失败</span><b>{{ info.fails }}<small> 次</small></b></div>
          <div><span>下一关</span><b class="next-name">{{ info.next }}</b></div>
        </div>

        <div class="duo">
          <span v-for="d in duo" :key="d.id" class="name-seal">
            <i :style="{ background: d.meta.accent }"></i>
            <b>{{ d.meta.name }}</b>
          </span>
        </div>

        <div class="foot">
          <span>点击或任意键继续</span>
          <span class="arrow">→</span>
        </div>
      </div>

      <div class="stamp">过</div>
      <div class="bar"></div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { STYLE_LABEL } from '../game/constants.js'
import { CHAR_META } from '../render/sprites.js'

const props = defineProps({ info: Object })
defineEmits(['next'])

const styleLabel = computed(() => STYLE_LABEL[props.info.style] || '')
const duo = computed(() => {
  const a = props.info.skins?.A || 'doubao'
  const b = props.info.skins?.B || 'naiwa'
  return [
    { id: a, meta: CHAR_META[a] || CHAR_META.doubao },
    { id: b, meta: CHAR_META[b] || CHAR_META.naiwa },
  ]
})
const timeText = computed(() => {
  const s = props.info.time || 0
  const m = Math.floor(s / 60)
  const r = Math.floor(s % 60)
  return m > 0 ? `${m}:${String(r).padStart(2, '0')}` : `${r}s`
})
</script>

<style scoped>
.clear {
  position: absolute; inset: 0; z-index: 45; display: grid; place-items: center; overflow: hidden;
  background: rgba(241,231,211,.66); backdrop-filter: blur(4px);
  animation: fadeIn .3s ease-out;
}
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
.splash { position: absolute; width: 1620px; opacity: .9; pointer-events: none; }
.blob { transform-box: fill-box; transform-origin: center; }
.b1 { animation: bloom .8s cubic-bezier(.16,1,.3,1) forwards; }
.b2 { animation: bloom .9s .06s cubic-bezier(.16,1,.3,1) forwards; }
.b3 { animation: bloom 1s .12s cubic-bezier(.16,1,.3,1) forwards; }
@keyframes bloom { from { transform: scale(.2); } to { transform: scale(1); } }
.specks { animation: fadeIn .8s .3s ease-out forwards; }

.scroll {
  position: relative; width: 1240px; min-height: 600px; display: grid; grid-template-columns: 240px 1fr;
  color: var(--ink);
  background:
    radial-gradient(120% 90% at 50% 8%, #FBF5E8 0%, #F1E7D3 55%, #E7DAC1 100%);
  box-shadow: 0 40px 100px rgba(0,0,0,.42);
  animation: scrollUp .62s cubic-bezier(.16,1,.3,1);
}
@keyframes scrollUp { from { transform: translateY(46px) scale(.98); } to { transform: none; } }
.scroll::before { content: ""; position: absolute; inset: 12px; border: 1px solid rgba(21,18,14,.22); pointer-events: none; }
.scroll::after {
  content: ""; position: absolute; inset: 0; pointer-events: none; opacity: .45; mix-blend-mode: multiply;
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='260' height='260'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='260' height='260' filter='url(%23n)' opacity='0.12'/></svg>");
}
.rail {
  border-right: 1px solid rgba(21,18,14,.22); padding: 44px 34px;
  display: flex; flex-direction: column; gap: 18px; position: relative; z-index: 2;
}
.idx { font-family: var(--latin); font-size: 11px; letter-spacing: .4em; color: var(--seal); }
.rail h2 { margin: 0; writing-mode: vertical-rl; font-size: 92px; letter-spacing: .16em; line-height: 1.05; font-weight: 700; }
.rail-note { margin-top: auto; font-size: 12px; letter-spacing: .3em; color: var(--grey); }
.body { position: relative; padding: 40px 52px 34px; display: flex; flex-direction: column; z-index: 2; }
.head { display: flex; justify-content: space-between; align-items: flex-start; gap: 24px; }
.kick { margin: 0; font-family: var(--latin); font-size: 10px; letter-spacing: .42em; color: var(--seal); }
h3 { margin: 8px 0 2px; font-size: 44px; letter-spacing: .16em; font-weight: 700; }
.meta { margin: 0; font-size: 12px; letter-spacing: .18em; color: var(--grey); }
.dots { display: flex; gap: 7px; align-items: center; padding-top: 10px; }
.dots i { width: 7px; height: 7px; border-radius: 50%; border: 1px solid rgba(21,18,14,.35); }
.dots i.done { background: var(--seal); border-color: var(--seal); }
.dots i.now { background: transparent; border-color: var(--seal); box-shadow: 0 0 0 3px rgba(176,58,44,.16); }

.stats { display: grid; grid-template-columns: 1fr 1fr 1.5fr; border-top: 1px solid rgba(21,18,14,.24); border-bottom: 1px solid rgba(21,18,14,.24); margin-top: 26px; }
.stats div { padding: 14px 0; display: grid; gap: 4px; }
.stats span { font-size: 10px; letter-spacing: .26em; color: var(--grey); }
.stats b { font-family: var(--latin); font-size: 30px; font-weight: 400; letter-spacing: .03em; }
.stats b small { font-family: var(--serif); font-size: 12px; letter-spacing: .1em; color: var(--grey); }
.stats .next-name { font-family: var(--serif); font-size: 20px; letter-spacing: .12em; line-height: 1.4; }

.duo { position: absolute; right: 56px; bottom: 92px; display: flex; gap: 12px; }
.name-seal {
  display: flex; flex-direction: column; align-items: center; gap: 8px;
  padding: 14px 12px; border: 1px solid rgba(21,18,14,.24); background: rgba(255,255,255,.18);
  animation: hop 1.8s ease-in-out infinite;
}
.name-seal:nth-child(2) { animation-delay: .24s; }
@keyframes hop { 0%, 100% { transform: translateY(0); } 45% { transform: translateY(-8px); } }
.name-seal i { width: 7px; height: 7px; border-radius: 50%; }
.name-seal b { writing-mode: vertical-rl; font-size: 22px; font-weight: 600; letter-spacing: .18em; }

.foot { display: flex; justify-content: space-between; align-items: center; font-size: 11px; letter-spacing: .24em; color: var(--grey); margin-top: auto; padding-top: 16px; }
.arrow { color: var(--seal); font-size: 16px; animation: nudge 1.2s ease-in-out infinite; }
@keyframes nudge { 0%, 100% { transform: translateX(0); } 50% { transform: translateX(6px); } }

.stamp {
  position: absolute; right: 40px; top: 176px; width: 88px; height: 88px; display: grid; place-items: center;
  background: var(--seal); color: #F8F1E2; font-size: 52px; font-weight: 700; line-height: 1;
  border-radius: 4px; transform: rotate(-6deg); box-shadow: inset 0 0 0 3px rgba(248,241,226,.5);
  animation: stampIn .46s .2s cubic-bezier(.16,1,.3,1) forwards;
}
@keyframes stampIn { from { transform: scale(2.4) rotate(-14deg); } to { transform: scale(1) rotate(-6deg); } }
.bar { position: absolute; left: 0; bottom: 0; height: 3px; width: 100%; background: var(--seal); transform-origin: left; animation: bar 2.6s linear forwards; }
@keyframes bar { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@media (prefers-reduced-motion: reduce) {
  .char, .arrow { animation: none; }
  .b1, .b2, .b3, .stamp, .bar { animation: none; }
}
</style>

<template>
  <div class="select">
    <div class="grain"></div>
    <svg class="mount" viewBox="0 0 980 660" aria-hidden="true">
      <path d="M0 660 L210 300 L400 660 Z" fill="#15120E" opacity="0.07" />
      <path d="M230 660 L560 160 L900 660 Z" fill="#15120E" opacity="0.11" />
      <path d="M620 660 L860 340 L1060 660 Z" fill="#15120E" opacity="0.06" />
      <path d="M120 150 Q340 80 560 140" stroke="#7C7468" stroke-width="2" fill="none" opacity="0.35" />
      <path d="M700 90 Q820 60 940 100" stroke="#7C7468" stroke-width="2" fill="none" opacity="0.28" />
    </svg>

    <header class="masthead">
      <h1>双影</h1>
      <span class="latin">TWIN SHADE</span>
      <p class="sub">两个人，一个键盘。<br />墨色世界，像素小人。<br />十二关，一段路。</p>
      <span class="stamp">同屏<br />共闯</span>
    </header>

    <section class="panel">
      <div class="pick-row">
        <div v-for="who in ['A', 'B']" :key="who" class="picker">
          <h2>影{{ who === 'A' ? '一' : '二' }} <span class="k">{{ who === 'A' ? 'P1' : 'P2' }}</span></h2>
          <div class="chips">
            <button
              v-for="(meta, id) in CHAR_META"
              :key="id"
              class="chip"
              :class="{ on: chosen[who] === id }"
              type="button"
              @click="chosen[who] = id"
            >
              <canvas :ref="(el) => setCanvas(who, id, el)" width="150" height="196"></canvas>
              <span>{{ meta.name }}</span>
            </button>
          </div>
        </div>
      </div>

      <div class="modes">
        <button class="mode" :class="{ on: mode === 'duo' }" type="button" @click="mode = 'duo'">
          <strong>双人同屏</strong><span>一个键盘，两个人同时按</span>
        </button>
        <button class="mode" :class="{ on: mode === 'solo' }" type="button" @click="mode = 'solo'">
          <strong>单人操控</strong><span>Tab 换人，分两次完成</span>
        </button>
      </div>

      <div class="brief">
        <svg class="wash" viewBox="0 0 400 300" aria-hidden="true">
          <circle cx="200" cy="150" r="118" fill="#15120E" opacity="0.05" />
          <circle cx="212" cy="142" r="92" fill="#B03A2C" opacity="0.05" />
          <path d="M40 236 Q200 208 360 236" stroke="#7C7468" stroke-width="2" fill="none" opacity="0.3" />
        </svg>
        <div class="brief-grid">
          <div><em>01</em><b>强制协作</b><span>每关都有一个人做不完的卡死点，必须说话、必须分工。</span></div>
          <div><em>02</em><b>失败便宜</b><span>半秒原地复活，三次才重来。失误是笑料，不是惩罚。</span></div>
          <div><em>03</em><b>画风反差</b><span>像素小人闯进水墨、卡通、像素三种世界，一关一换。</span></div>
        </div>
        <p class="brief-note">本局路线 · 四段各抽一关 · 末位固定最终关「墨海归宗」</p>
      </div>

      <div class="route-preview">
        <span class="rp-label">本局路线</span>
        <div class="rp-line">
          <span v-for="(s, i) in ROUTE" :key="i" class="rp-step" :class="{ final: s.final }">
            <i>{{ s.num }}</i>
            <b>{{ s.name }}</b>
          </span>
        </div>
      </div>

      <div class="foot">
        <div class="keys">
          <div>
            <b>影一</b>
            <span class="keycap">A</span><span class="keycap">D</span> 移动
            <span class="keycap">W</span> 跳
            <span class="keycap">S</span> 蹲
            <span class="keycap">F</span> 互动
            <span class="keycap">G</span> 推
          </div>
          <div>
            <b>影二</b>
            <span class="keycap">←</span><span class="keycap">→</span> 移动
            <span class="keycap">↑</span> 跳
            <span class="keycap">↓</span> 蹲
            <span class="keycap">Enter</span> 互动
            <span class="keycap">/</span> 推
          </div>
          <div class="solo-note">单人：两人共用影一按键，<span class="keycap">Tab</span> 切换</div>
        </div>
        <button class="cta" type="button" @click="start">开 局 <em>START</em></button>
      </div>
    </section>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted, onBeforeUnmount } from 'vue'
import { CHAR_META, drawPortrait } from '../render/sprites.js'

const emit = defineEmits(['select'])

const chosen = reactive({ A: 'doubao', B: 'naiwa' })
const mode = ref('duo')
const ROUTE = [
  { num: '壹', name: '第一段 · 抽一关' },
  { num: '贰', name: '第二段 · 抽一关' },
  { num: '叁', name: '第三段 · 抽一关' },
  { num: '肆', name: '第四段 · 抽一关' },
  { num: '终', name: '墨海归宗', final: true },
]
const canvases = new Map()
let raf = 0
let t = 0
let last = 0

function setCanvas(who, id, el) {
  if (!el) return
  canvases.set(who + id, { el, who, id })
}

function preview(now) {
  t = now / 1000
  for (const { el, who, id } of canvases.values()) {
    const ctx = el.getContext('2d')
    ctx.clearRect(0, 0, el.width, el.height)
    const active = chosen[who] === id
    ctx.save()
    ctx.globalAlpha = active ? 1 : 0.72
    drawPortrait(ctx, id, el.width / 2, el.height * 0.97, el.height * 0.9, t + (who === 'B' ? 0.7 : 0))
    ctx.restore()
  }
}

function loop(now) {
  raf = requestAnimationFrame(loop)
  if (now - last < 40) return
  last = now
  preview(now)
}

function start() {
  emit('select', { mode: mode.value, skinA: chosen.A, skinB: chosen.B })
}

onMounted(() => {
  raf = requestAnimationFrame(loop)
})
onBeforeUnmount(() => cancelAnimationFrame(raf))
</script>

<style scoped>
.select {
  position: absolute; inset: 0; color: var(--ink); z-index: 40; overflow: hidden;
  display: grid; grid-template-columns: 640px 1fr;
  background:
    radial-gradient(120% 90% at 50% 8%, #FBF5E8 0%, #F1E7D3 55%, #E7DAC1 100%);
}
.select::after {
  content: ""; position: absolute; inset: 0; pointer-events: none;
  box-shadow: inset 0 0 220px rgba(70,50,30,.16), inset 0 0 0 1px rgba(26,25,24,.08);
}
.grain {
  position: absolute; inset: 0; pointer-events: none; opacity: .5; mix-blend-mode: multiply;
  background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='260' height='260'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='260' height='260' filter='url(%23n)' opacity='0.14'/></svg>");
}
.mount { position: absolute; left: -70px; bottom: -50px; width: 980px; pointer-events: none; }

.masthead { position: relative; padding: 96px 0 0 110px; animation: rise 700ms cubic-bezier(.22,1,.36,1); }
@keyframes rise { from { transform: translateY(22px); } to { transform: none; } }
.title, h1 {
  margin: 0; writing-mode: vertical-rl; font-size: 198px; line-height: 1; letter-spacing: .14em;
  font-weight: 700; text-shadow: 0 2px 0 rgba(255,255,255,.4);
}
.latin { writing-mode: vertical-rl; margin: 26px 0 0 16px; font-family: var(--latin); font-size: 13px; letter-spacing: .5em; color: var(--grey); display: inline-block; }
.sub { position: absolute; left: 356px; top: 112px; writing-mode: vertical-rl; font-size: 19px; line-height: 2.2; letter-spacing: .22em; color: var(--ink-2); margin: 0; max-height: 620px; }
.stamp {
  position: absolute; left: 116px; bottom: 100px; display: inline-grid; place-items: center;
  width: 76px; height: 76px; background: var(--seal); color: var(--paper-2);
  font-size: 20px; line-height: 1.16; letter-spacing: .08em; text-align: center; border-radius: 3px;
  transform: rotate(-4deg); box-shadow: inset 0 0 0 2px rgba(248,241,226,.5);
}

.panel { position: relative; padding: 80px 88px 0 24px; display: flex; flex-direction: column; }
.pick-row { display: grid; grid-template-columns: 1fr 1fr; gap: 44px; animation: rise 700ms 80ms cubic-bezier(.22,1,.36,1); }
.picker h2 {
  margin: 0 0 16px; font-size: 24px; letter-spacing: .26em; font-weight: 600;
  display: flex; align-items: center; gap: 14px;
}
.picker h2::after { content: ""; flex: 1; height: 1px; background: rgba(21,18,14,.32); }
.picker h2 .k { font-family: var(--latin); font-size: 10px; letter-spacing: .3em; color: var(--seal); }
.chips { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.chip {
  background: transparent; border: 1px solid rgba(21,18,14,.2); padding: 8px 6px 10px; cursor: pointer;
  border-radius: 2px; display: grid; justify-items: center; gap: 4px; font-family: var(--serif);
  transition: border-color .24s, background .24s, transform .24s;
}
.chip canvas { display: block; width: 150px; height: 196px; }
.chip span { font-size: 14px; letter-spacing: .18em; color: var(--ink-2); }
.chip:hover { transform: translateY(-3px); border-color: rgba(176,58,44,.5); }
.chip.on { border-color: var(--seal); background: rgba(176,58,44,.06); }
.chip.on span { color: var(--seal); }

.modes { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 24px; animation: rise 700ms 160ms cubic-bezier(.22,1,.36,1); }

.brief { position: relative; margin-top: 46px; padding: 26px 0 0; border-top: 1px solid rgba(21,18,14,.16); }
.brief .wash { position: absolute; right: 40px; top: -104px; width: 380px; pointer-events: none; }
.brief-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 34px; }
.brief-grid div { display: grid; gap: 8px; align-content: start; }
.brief-grid em { font-style: normal; font-family: var(--latin); font-size: 10px; letter-spacing: .28em; color: var(--seal); }
.brief-grid b { font-size: 17px; letter-spacing: .18em; font-weight: 600; }
.brief-grid span { font-size: 12px; line-height: 1.9; color: var(--grey); letter-spacing: .04em; }
.brief-note { margin: 24px 0 0; font-size: 11px; letter-spacing: .2em; color: var(--grey); }

.route-preview { display: flex; align-items: center; gap: 26px; margin-top: 30px; padding-top: 22px; border-top: 1px solid rgba(21,18,14,.14); }
.rp-label { font-size: 11px; letter-spacing: .3em; color: var(--grey); writing-mode: vertical-rl; }
.rp-line { flex: 1; display: flex; align-items: center; gap: 10px; }
.rp-step { flex: 1; display: flex; align-items: center; gap: 10px; padding: 8px 12px; border: 1px solid rgba(21,18,14,.16); border-radius: 2px; }
.rp-step i { font-style: normal; font-family: var(--latin); font-size: 13px; color: var(--seal); letter-spacing: .1em; }
.rp-step b { font-size: 11px; font-weight: 400; letter-spacing: .1em; color: var(--ink-2); white-space: nowrap; }
.rp-step.final { background: var(--ink); border-color: var(--ink); }
.rp-step.final i { color: #E9A79C; }
.rp-step.final b { color: var(--paper-2); }
.mode {
  text-align: left; background: transparent; border: 1px solid rgba(21,18,14,.28); padding: 16px 22px;
  cursor: pointer; font-family: var(--serif); display: grid; gap: 6px; transition: .24s; border-radius: 2px;
}
.mode strong { font-size: 21px; letter-spacing: .18em; font-weight: 600; }
.mode span { font-size: 12px; color: var(--grey); letter-spacing: .1em; }
.mode:hover { border-color: rgba(21,18,14,.6); }
.mode.on { background: var(--ink); border-color: var(--ink); color: var(--paper-2); }
.mode.on span { color: rgba(248,241,226,.6); }

.foot { margin-top: auto; padding-bottom: 58px; display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; animation: rise 700ms 240ms cubic-bezier(.22,1,.36,1); }
.keys { display: grid; gap: 9px; font-size: 12px; color: var(--grey); letter-spacing: .08em; }
.keys b { color: var(--ink-2); font-weight: 600; letter-spacing: .16em; font-size: 12px; margin-right: 6px; }
.keys .solo-note { font-size: 11px; color: var(--seal); letter-spacing: .1em; }
.keycap {
  display: inline-grid; place-items: center; min-width: 24px; height: 22px; padding: 0 6px; margin: 0 2px;
  border: 1px solid rgba(21,18,14,.35); border-bottom-width: 2px; border-radius: 3px;
  font-family: var(--latin); font-size: 10px; letter-spacing: .06em; color: var(--ink);
  background: rgba(255,255,255,.3);
}
.cta {
  position: relative; display: inline-flex; align-items: center; gap: 16px; background: var(--ink); color: var(--paper-2);
  border: 0; cursor: pointer; font-family: var(--serif); font-size: 25px; letter-spacing: .34em; padding: 21px 44px 21px 50px;
  clip-path: polygon(2% 8%, 97% 0, 100% 84%, 4% 100%);
  transition: transform .24s cubic-bezier(.22,1,.36,1), background .24s;
}
.cta:hover { transform: translateY(-3px); background: #241F19; }
.cta em { font-style: normal; font-family: var(--latin); font-size: 10px; letter-spacing: .3em; color: rgba(248,241,226,.55); }
.cta::after { content: ""; width: 9px; height: 9px; background: var(--seal); border-radius: 50%; box-shadow: 0 0 0 3px rgba(176,58,44,.22); }
</style>

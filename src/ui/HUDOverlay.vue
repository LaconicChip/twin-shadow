<template>
  <div class="hud-layer">
    <div class="hud-ui">
      <button class="icon" type="button" :class="{ on: guideOpen }" aria-label="按键指南" title="按键指南" @click="guideOpen = !guideOpen">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
          <rect x="2.5" y="6" width="19" height="12" rx="2" />
          <path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M8 14h8" />
        </svg>
      </button>
      <button class="icon" type="button" :aria-label="muted ? '打开声音' : '静音'" :title="muted ? '打开声音' : '静音'" @click="$emit('toggle-mute')">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 9v6h4l5 4V5L8 9H4Z" />
          <path v-if="!muted" d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
          <path v-else d="M17 9l4 6M21 9l-4 6" />
        </svg>
      </button>
      <button class="icon" type="button" aria-label="回到选人" title="回到选人" @click="guideOpen = false; confirmQuit = true">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M10 5 4 11l6 6" />
          <path d="M4 11h9a5 5 0 0 1 5 5v2" />
        </svg>
      </button>
    </div>

    <section v-if="guideOpen" class="sheet guide" @click.stop>
      <header>
        <span class="seal">键</span>
        <h3>按键指南</h3>
        <button class="close" type="button" aria-label="关闭指南" @click="guideOpen = false">×</button>
      </header>
      <div class="cols">
        <div class="col">
          <h4>影一 <em>A</em></h4>
          <p><span class="cap">A</span><span class="cap">D</span> 左右移动</p>
          <p><span class="cap">W</span> 跳跃</p>
          <p><span class="cap">S</span> 蹲低 / 空中快落</p>
          <p><span class="cap">F</span> 互动</p>
          <p><span class="cap">G</span> 推队友</p>
        </div>
        <div class="col">
          <h4>影二 <em>B</em></h4>
          <p><span class="cap">←</span><span class="cap">→</span> 左右移动</p>
          <p><span class="cap">↑</span> 跳跃</p>
          <p><span class="cap">↓</span> 蹲低 / 空中快落</p>
          <p><span class="cap">Enter</span> 互动</p>
          <p><span class="cap">/</span> 推队友</p>
        </div>
      </div>
      <div class="solo">
        <b>单人操控</b>
        <span><span class="cap">Tab</span> 切换角色；切到影二后同样使用 <span class="cap">A</span><span class="cap">D</span><span class="cap">W</span><span class="cap">S</span><span class="cap">F</span><span class="cap">G</span>。</span>
      </div>
      <p class="tip">靠近队友按互动可拉一把；两侧机关要两个人配合。</p>
    </section>

    <div v-if="confirmQuit" class="mask" @click.self="confirmQuit = false">
      <div class="confirm" role="dialog" aria-modal="true" aria-label="返回选人确认">
        <span class="seal big">归</span>
        <h3>返回选人？</h3>
        <p>本局进度不会保存，要现在离开吗？</p>
        <div class="acts">
          <button type="button" class="btn ghost small" @click="confirmQuit = false">继续游戏</button>
          <button type="button" class="btn small" @click="quit">返回选人</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'

defineProps({ muted: Boolean, levelName: String, mode: String })
const emit = defineEmits(['toggle-mute', 'quit', 'pause-change'])
const guideOpen = ref(false)
const confirmQuit = ref(false)

watch([guideOpen, confirmQuit], ([g, c]) => emit('pause-change', g || c), { flush: 'sync' })

function quit() {
  confirmQuit.value = false
  guideOpen.value = false
  emit('quit')
}
</script>

<style scoped>
.hud-layer { position: absolute; inset: 0; z-index: 20; pointer-events: none; }
.hud-ui { position: absolute; right: 30px; bottom: 20px; display: flex; gap: 8px; pointer-events: auto; }
.icon {
  display: grid; place-items: center; width: 38px; height: 38px; padding: 0;
  color: rgba(248,241,226,.78); background: rgba(21,18,14,.28);
  border: 1px solid rgba(248,241,226,.18); border-radius: 50%;
  cursor: pointer; backdrop-filter: blur(3px); transition: background .2s, color .2s, transform .2s;
}
.icon:hover, .icon.on { background: rgba(21,18,14,.62); color: #F8F1E2; transform: translateY(-2px); }
.icon:active { transform: translateY(0); }

.sheet.guide {
  pointer-events: auto;
  position: absolute; right: 30px; bottom: 70px; width: 560px;
  padding: 22px 26px 20px;
  background: linear-gradient(180deg, #FBF5E8, #F1E7D3);
  border: 1px solid rgba(21,18,14,.16);
  box-shadow: 0 24px 60px rgba(0,0,0,.42);
  animation: sheetIn .26s cubic-bezier(.22,1,.36,1);
}
@keyframes sheetIn { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
.sheet.guide::before { content: ""; position: absolute; inset: 8px; border: 1px solid rgba(21,18,14,.18); pointer-events: none; }
.guide header { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
.guide h3 { margin: 0; font-size: 26px; letter-spacing: .18em; font-weight: 700; }
.seal {
  display: inline-grid; place-items: center; width: 38px; height: 38px;
  background: #B03A2C; color: #F8F1E2; font-size: 20px; border-radius: 2px; transform: rotate(-3deg);
}
.seal.big { width: 46px; height: 46px; font-size: 24px; }
.close {
  margin-left: auto; width: 30px; height: 30px; border: 1px solid rgba(21,18,14,.2);
  background: transparent; color: #7C7468; font-size: 22px; line-height: 1; cursor: pointer;
}
.close:hover { background: rgba(21,18,14,.06); color: #15120E; }
.cols { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
.col h4 { margin: 0 0 8px; font-size: 18px; letter-spacing: .12em; }
.col h4 em { font-style: normal; color: #B03A2C; font-size: 13px; margin-left: 6px; }
.col p { margin: 6px 0; font-size: 15px; color: #2C2620; display: flex; align-items: center; gap: 5px; flex-wrap: wrap; }
.cap {
  display: inline-grid; place-items: center; min-width: 26px; height: 26px; padding: 0 7px;
  border: 1px solid rgba(21,18,14,.35); border-bottom-width: 2px; border-radius: 3px;
  background: #F8F1E2; font-size: 13px; font-family: Georgia, "Times New Roman", serif;
}
.solo {
  margin-top: 14px; padding: 10px 12px; border-top: 1px solid rgba(21,18,14,.16);
  font-size: 14px; color: #2C2620; display: flex; gap: 10px; align-items: baseline; line-height: 1.7;
}
.solo b { color: #B03A2C; letter-spacing: .1em; white-space: nowrap; }
.tip { margin: 8px 0 0; font-size: 12px; letter-spacing: .08em; color: #7C7468; }

.mask { position: absolute; inset: 0; pointer-events: auto; display: grid; place-items: center; background: rgba(21,18,14,.5); backdrop-filter: blur(2px); }
.confirm {
  width: 440px; padding: 30px 32px 26px; text-align: center;
  background: linear-gradient(180deg, #FBF5E8, #F1E7D3);
  border: 1px solid rgba(21,18,14,.18);
  box-shadow: 0 30px 80px rgba(0,0,0,.5);
  position: relative;
  animation: sheetIn .22s cubic-bezier(.22,1,.36,1);
}
.confirm .seal { margin-bottom: 8px; }
.confirm h3 { margin: 10px 0 8px; font-size: 28px; letter-spacing: .18em; }
.confirm p { margin: 0 0 22px; font-size: 15px; color: #7C7468; letter-spacing: .06em; }
.acts { display: flex; gap: 12px; justify-content: center; }
.acts .btn { font-size: 16px; padding: 10px 24px; letter-spacing: .16em; }
</style>

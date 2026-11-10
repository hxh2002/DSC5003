<script setup>
import BrandLogo from '@/components/BrandLogo.vue';

const specimens = [
  { glyph: '粥', name: '砂锅粥', serial: 'No.012', score: '4.6', hue: 88, cls: 's1' },
  { glyph: '烧', name: '烧鹅濑粉', serial: 'No.027', score: '4.8', hue: 34, cls: 's2' },
  { glyph: '面', name: '牛腩捞面', serial: 'No.041', score: '4.3', hue: 8, cls: 's3' }
];
const year = new Date().getFullYear();
</script>

<template>
  <div class="art">
    <header class="art-top">
      <BrandLogo :height="34" />
      <span class="eyebrow">Field Notes · Vol.{{ String(year % 100).padStart(2, '0') }}</span>
    </header>
    <div class="art-title">
      <span class="eyebrow">CityU DG · Food Research</span>
      <h1 class="serif">美食<br />研究计划</h1>
      <p class="sub">香港城市大学（东莞）周边</p>
    </div>
    <div class="stage" aria-hidden="true">
      <svg class="plate" viewBox="0 0 320 320">
        <circle class="plate-fill" cx="160" cy="170" r="128" />
        <circle class="ink draw" cx="160" cy="170" r="128" pathLength="1" />
        <circle class="ink draw thin d1" cx="161.5" cy="168.5" r="126" pathLength="1" />
        <circle class="rim" cx="160" cy="170" r="98" />
        <path class="bowl-fill" d="M88 160h144a72 64 0 0 1-144 0z" />
        <path class="ink draw d2" d="M84 160h152M88 160a72 64 0 0 0 144 0M132 222c6 6 50 6 56 0" pathLength="1" />
        <path class="noodle draw d3" d="M100 156c10-14 20 6 30-6s20 8 30-4 20 8 30-4 20 6 30-4" pathLength="1" />
        <path class="noodle draw d4" d="M106 150c10-10 18 4 28-4s18 6 28-2 18 6 28-2 18 4 26-2" pathLength="1" />
        <ellipse class="egg" cx="190" cy="146" rx="17" ry="12" />
        <circle class="yolk" cx="192" cy="146" r="6.5" />
        <path class="leaf draw d5" d="M118 146c-4-14 8-22 20-20-2 12-10 20-20 20zM118 146l14-14" pathLength="1" />
        <g class="chopsticks">
          <path class="ink stick" d="M214 120 292 36" />
          <path class="ink stick" d="M224 126 300 48" />
        </g>
        <path class="steam" d="M134 112c-8-10 8-16 0-28s6-16 0-24" />
        <path class="steam st2" d="M160 106c-8-10 8-16 0-28s6-16 0-24" />
        <path class="steam st3" d="M186 112c-8-10 8-16 0-28s6-16 0-24" />
        <path class="note-line" d="M200 146h46l12-14" />
        <path class="note-line" d="M114 140H66l-10 12" />
        <text class="note" x="262" y="128">fig.1</text>
        <text class="note" x="22" y="166">fig.2</text>
      </svg>
      <div v-for="(specimen, index) in specimens" :key="specimen.serial" class="spec card" :class="specimen.cls" :style="{ '--i': index }">
        <div class="spec-cover" :style="{ '--cover-h': specimen.hue, background: `oklch(var(--cover-l) var(--cover-c) ${specimen.hue})`, color: `oklch(var(--cover-ink-l) 0.09 ${specimen.hue})` }">
          <span class="spec-serial mono">{{ specimen.serial }}</span>
          <span class="spec-glyph serif">{{ specimen.glyph }}</span>
        </div>
        <div class="spec-body">
          <strong>{{ specimen.name }}</strong>
          <span class="mono spec-score">★ {{ specimen.score }}</span>
        </div>
      </div>
      <span class="stamp art-stamp">已收录</span>
    </div>
    <footer class="art-foot mono">
      <span>22.90°N · 113.88°E</span>
      <span>{{ year }}</span>
    </footer>
  </div>
</template>

<style scoped>
.art {
  background:
    linear-gradient(90deg, transparent 0 calc(clamp(28px, 4vw, 56px) - 14px), color-mix(in srgb, var(--accent) 35%, transparent) calc(clamp(28px, 4vw, 56px) - 14px) calc(clamp(28px, 4vw, 56px) - 13px), transparent 0),
    repeating-linear-gradient(180deg, transparent 0 31px, var(--line) 31px 32px),
    var(--bg-elev);
  border-right: 1px solid var(--line);
  display: flex;
  flex-direction: column;
  gap: 24px;
  height: 100%;
  padding: 36px clamp(28px, 4vw, 56px);
  position: relative;
  overflow: hidden;
}
.art-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
}
.art-title {
  animation: rise var(--dur-slow) var(--ease-out) both;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.art-title h1 {
  font-size: var(--fs-display);
  letter-spacing: .02em;
  font-weight: 800;
  line-height: 1.05;
}
.sub {
  font-family: var(--font-serif);
  color: var(--ink-2);
  font-size: var(--fs-md);
}
.stage {
  flex: 1;
  display: grid;
  place-items: center;
  min-height: 300px;
  position: relative;
}
.plate { width: min(100%, 400px, 52dvh); height: auto; overflow: visible; }
.plate-fill {
  fill: var(--surface);
  filter: drop-shadow(0 18px 30px color-mix(in srgb, var(--ink) 12%, transparent));
}
.ink {
  fill: none;
  stroke: var(--ink-2);
  stroke-width: 1.6px;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.thin { stroke-width: .8px; opacity: .6; }
.rim {
  fill: none;
  stroke: var(--line-strong);
  stroke-dasharray: 2 6;
  stroke-linecap: round;
}
.bowl-fill { fill: var(--accent-wash); }
.noodle { fill: none; stroke: var(--amber); stroke-width: 2.2px; stroke-linecap: round; }
.egg { fill: var(--surface); stroke: var(--ink-3); stroke-width: 1px; }
.yolk { fill: var(--star); }
.leaf { fill: var(--olive-soft); stroke: var(--olive); stroke-width: 1.4px; stroke-linejoin: round; }
.stick { stroke-width: 3.2px; stroke: var(--ink-3); }
.chopsticks {
  transform-origin: 220px 124px;
  animation: nudge 6s var(--ease-in-out) infinite alternate;
}
.steam {
  fill: none;
  stroke: var(--ink-3);
  stroke-width: 1.4px;
  stroke-linecap: round;
  stroke-dasharray: 6 8;
  opacity: 0;
  animation: steam 3.6s var(--ease-out) infinite;
}
.st2 { animation-delay: 1.2s; }
.st3 { animation-delay: 2.4s; }
.note-line { fill: none; stroke: var(--accent); stroke-width: 1px; stroke-dasharray: 3 3; opacity: .8; }
.note { fill: var(--accent-ink); font-family: var(--font-mono); letter-spacing: .06em; font-size: 11px; }
.draw {
  stroke-dasharray: 1;
  stroke-dashoffset: 1px;
  animation: draw 1.6s var(--ease-out) forwards;
}
.d1 { animation-delay: .25s; }
.d2 { animation-delay: .5s; }
.d3 { animation-delay: .8s; }
.d4 { animation-delay: 1s; }
.d5 { animation-delay: 1.2s; }
.spec {
  border-radius: var(--radius-md);
  width: 132px;
  box-shadow: var(--shadow-2);
  animation: rise var(--dur-slow) var(--ease-out) both, float 7s var(--ease-in-out) infinite alternate;
  animation-delay: calc(.4s + var(--i) * .12s), calc(var(--i) * -2.3s);
  position: absolute;
  overflow: hidden;
}
.spec-cover { height: 74px; position: relative; overflow: hidden; }
.spec-serial { opacity: .75; font-size: 10px; position: absolute; top: 6px; left: 8px; }
.spec-glyph { font-size: 72px; font-weight: 800; line-height: 1; position: absolute; bottom: -18px; right: -4px; }
.spec-body {
  display: flex;
  font-size: var(--fs-xs);
  justify-content: space-between;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
}
.spec-score { color: var(--star); font-size: 11px; }
.s1 { top: 6%; left: 2%; rotate: -7deg; }
.s2 { top: 34%; right: 0; rotate: 5deg; }
.s3 { bottom: 2%; left: 8%; rotate: 3deg; }
.art-stamp {
  font-size: var(--fs-md);
  animation: stamp-in .6s var(--ease-spring) 1.4s both;
  position: absolute;
  bottom: 8%;
  right: 14%;
}
.art-foot {
  display: flex;
  font-size: var(--fs-xs);
  color: var(--ink-3);
  letter-spacing: .08em;
  justify-content: space-between;
}
@keyframes draw { to { stroke-dashoffset: 0; } }
@keyframes float { from { translate: 0 -6px; } to { translate: 0 8px; } }
@keyframes nudge { from { transform: rotate(0); } to { transform: rotate(-4deg) translate(-2px, 2px); } }
@keyframes steam {
  0% { opacity: 0; transform: translateY(8px); }
  30% { opacity: .7; }
  100% { opacity: 0; transform: translateY(-18px); }
}
@media (prefers-reduced-motion: reduce) {
  .art-title, .draw, .spec, .chopsticks, .steam, .art-stamp { animation: none; }
  .draw { stroke-dashoffset: 0; }
  .steam { opacity: .5; }
}
</style>

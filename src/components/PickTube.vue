<script setup>
import { useId } from 'vue';

defineProps({
  phase: {
    type: String,
    default: 'idle',
    validator: value => ['idle', 'charging', 'shaking', 'slowing', 'revealing', 'done'].includes(value)
  }
});
const id = `pick-tube-${useId()}`;
const sticks = [
  { x:133, y:116, angle:-12 },
  { x:142, y:103, angle:-8 },
  { x:151, y:111, angle:-3 },
  { x:162, y:109, angle:4 },
  { x:171, y:104, angle:8 },
  { x:180, y:118, angle:12 },
  { x:154, y:96, angle:0, chosen:true }
];
const particles = [{ x:69, y:127, r:2 }, { x:88, y:80, r:2.5 }, { x:229, y:91, r:2 }, { x:251, y:139, r:2.5 }, { x:76, y:219, r:1.5 }, { x:242, y:231, r:1.5 }];
</script>

<template>
  <svg class="pick-tube" :class="`phase-${phase}`" viewBox="0 0 320 310" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient :id="`${id}-body`" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="var(--tube-edge)" />
        <stop offset=".32" stop-color="var(--accent)" />
        <stop offset=".56" stop-color="var(--tube-light)" />
        <stop offset="1" stop-color="var(--tube-edge)" />
      </linearGradient>
      <linearGradient :id="`${id}-bamboo`" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="var(--bamboo-edge)" />
        <stop offset=".45" stop-color="var(--bamboo-light)" />
        <stop offset="1" stop-color="var(--bamboo-base)" />
      </linearGradient>
      <linearGradient :id="`${id}-cavity`" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="var(--tube-dark)" />
        <stop offset="1" stop-color="var(--tube-edge)" />
      </linearGradient>
      <radialGradient :id="`${id}-shadow`">
        <stop offset="0" stop-color="var(--ink)" stop-opacity=".18" />
        <stop offset="1" stop-color="var(--ink)" stop-opacity="0" />
      </radialGradient>
      <clipPath :id="`${id}-channel`" clipPathUnits="userSpaceOnUse">
        <path d="M0 0H320V160H214V288H106V160H0Z" />
      </clipPath>
    </defs>

    <g class="halo" fill="none" stroke="var(--amber)">
      <circle cx="160" cy="164" r="111" stroke-opacity=".16" />
      <circle cx="160" cy="164" r="89" stroke-opacity=".12" stroke-dasharray="2 7" />
    </g>
    <g class="particles" fill="var(--amber)">
      <circle v-for="(particle, i) in particles" :key="i" :cx="particle.x" :cy="particle.y" :r="particle.r" />
    </g>
    <ellipse cx="160" cy="294" rx="73" ry="9" :fill="`url(#${id}-shadow)`" />

    <g class="tube-motion">
      <ellipse cx="160" cy="160" rx="61" ry="17" fill="var(--tube-light)" />
      <ellipse cx="160" cy="160" rx="55" ry="12" :fill="`url(#${id}-cavity)`" />
      <path d="M105 160C105 153 130 148 160 148S215 153 215 160" fill="none" stroke="var(--tube-dark)" stroke-opacity=".45" />

      <g :clip-path="`url(#${id}-channel)`">
        <g v-for="(stick, i) in sticks" :key="i" class="stick-position" :style="{ '--stick-angle':`${stick.angle}deg`, '--stick-origin':`${stick.x + 6}px 258px` }">
          <g class="stick-lift" :class="{ chosen:stick.chosen }">
            <g class="stick-rattle">
              <rect :x="stick.x" :y="stick.y" width="12" :height="258 - stick.y" rx="3" :fill="`url(#${id}-bamboo)`" stroke="var(--bamboo-edge)" stroke-width=".8" />
              <rect :x="stick.x + .5" :y="stick.y + .5" width="11" height="17" rx="2.5" fill="var(--accent)" />
              <path :d="`M${stick.x + 2} ${stick.y + 18}h8`" stroke="var(--amber)" stroke-width="1.5" />
              <path :d="`M${stick.x + 3} ${stick.y + 43}v20`" stroke="var(--bamboo-edge)" stroke-opacity=".45" />
              <text :x="stick.x + 6" :y="stick.y + 33" class="stick-mark" text-anchor="middle">吉</text>
            </g>
          </g>
        </g>
      </g>

      <path d="M100 160C100 170 127 177 160 177S220 170 220 160L216 266Q214 286 160 288Q106 286 104 266Z" :fill="`url(#${id}-body)`" stroke="var(--tube-edge)" stroke-width="1" />
      <path d="M117 178L120 271M134 182L136 278M186 182L184 278M203 178L200 271" fill="none" stroke="var(--tube-dark)" stroke-opacity=".18" stroke-width="1.5" />
      <path d="M107 263Q160 279 213 263M108 269Q160 285 212 269" fill="none" stroke="var(--bamboo-light)" stroke-opacity=".38" />
      <g class="tube-label">
        <rect x="136" y="193" width="48" height="65" rx="5" fill="var(--bamboo-light)" stroke="var(--bamboo-edge)" />
        <rect x="140" y="197" width="40" height="57" rx="2" fill="none" stroke="var(--amber)" stroke-opacity=".5" stroke-width=".7" />
        <text x="160" y="231" class="label-title" text-anchor="middle">签</text>
        <text x="160" y="246" class="label-subtitle" text-anchor="middle">今日好味</text>
      </g>
      <path d="M99 160A61 17 0 0 0 221 160L215 160A55 12 0 0 1 105 160Z" fill="var(--tube-light)" stroke="var(--tube-edge)" stroke-width=".7" />
      <path d="M100 161C103 171 128 177 160 177S217 171 220 161" fill="none" stroke="var(--bamboo-light)" stroke-opacity=".5" stroke-width="1.2" />
    </g>
  </svg>
</template>

<style scoped>
.pick-tube {
  --tube-shade:#392116;
  --tube-edge:color-mix(in srgb,var(--accent) 78%,var(--tube-shade));
  --tube-light:color-mix(in srgb,var(--accent) 76%,var(--amber));
  --tube-dark:color-mix(in srgb,var(--accent) 35%,var(--tube-shade));
  --bamboo-base:color-mix(in srgb,var(--amber) 24%,var(--surface));
  --bamboo-light:color-mix(in srgb,var(--amber) 13%,var(--surface));
  --bamboo-edge:color-mix(in srgb,var(--amber) 66%,var(--surface));
  display:block;
  width:min(100%,280px);
  height:auto;
  flex-shrink:0;
  overflow:hidden;
}
.tube-motion, .stick-position, .stick-lift, .stick-rattle, .halo, .particles { transform-box:view-box; }
.tube-motion { transform-origin:160px 276px; }
.stick-position { transform-origin:var(--stick-origin); transform:rotate(var(--stick-angle)); }
.stick-lift, .stick-rattle { transform-origin:160px 258px; transform:translateY(0); }
.halo, .particles { transform-origin:160px 164px; transition:opacity .65s,transform .65s var(--ease-out); }
.particles { opacity:0; transform:scale(.94); }
.stick-mark { fill:var(--accent-ink); font-family:var(--font-serif); font-size:8px; }
.tube-label { fill:var(--accent-ink); font-family:var(--font-serif); }
.label-title { font-size:29px; font-weight:700; }
.label-subtitle { font-size:7px; letter-spacing:1px; }
.phase-charging .tube-motion { animation:tube-charge .3s ease-in-out both; }
.phase-shaking .tube-motion { animation:tube-shake .3s ease-in-out infinite; }
.phase-shaking .stick-rattle { animation:stick-rattle .3s ease-in-out infinite; }
.phase-slowing .tube-motion { animation:tube-settle .8s ease-out both; }
.phase-slowing .stick-rattle { animation:stick-settle .8s ease-out both; }
.phase-revealing .chosen, .phase-done .chosen { transform:translateY(-72px); transition:transform .65s var(--ease-out); }
.phase-revealing .halo, .phase-done .halo { opacity:.6; transform:scale(1.04); }
.phase-revealing .particles, .phase-done .particles { opacity:.65; transform:scale(1); }
@keyframes tube-charge { 0%,100% { transform:translateY(0) rotate(0); } 50% { transform:translateY(3px) rotate(-2deg); } }
@keyframes tube-shake { 0%,100% { transform:translate(0,0) rotate(0); } 25% { transform:translate(-1px,1px) rotate(-4deg); } 50% { transform:translate(0,-2px) rotate(0); } 75% { transform:translate(1px,1px) rotate(4deg); } }
@keyframes tube-settle { 0%,100% { transform:translate(0,0) rotate(0); } 22% { transform:translate(0,-1px) rotate(-3deg); } 52% { transform:translate(0,0) rotate(2deg); } 76% { transform:translate(0,0) rotate(-1deg); } }
@keyframes stick-rattle { 0%,50%,100% { transform:translateY(0); } 25%,75% { transform:translateY(-3px); } }
@keyframes stick-settle { 0%,52%,100% { transform:translateY(0); } 22% { transform:translateY(-2px); } 76% { transform:translateY(-1px); } }
@media (prefers-reduced-motion:reduce) {
  .pick-tube * { animation:none !important; transition:none !important; }
}
</style>

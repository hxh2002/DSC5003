<script setup>
import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue';
import AppModal from './AppModal.vue';
import AppIcon from './AppIcon.vue';
import { toast } from '@/composables/useToast.js';
import { errorMessage } from '@/lib/errors.js';
const props = defineProps({ file: { type: [File, Blob], default: null }, busy: Boolean });
const emit = defineEmits(['close', 'confirm']);
const stage = ref(null);
const image = ref(null);
const url = ref('');
const size = ref(280);
const dimensions = reactive({ w: 0, h: 0 });
const center = reactive({ x: 0, y: 0 });
const zoom = ref(1);
const scale = computed(() => dimensions.w ? size.value / Math.min(dimensions.w, dimensions.h) * zoom.value : 1);
const imageStyle = computed(() => ({ width: `${dimensions.w}px`, height: `${dimensions.h}px`, transform: `translate(${size.value / 2 - center.x * scale.value}px, ${size.value / 2 - center.y * scale.value}px) scale(${scale.value})` }));
function clamp() { const half = size.value / 2 / scale.value; center.x = Math.min(Math.max(center.x, half), dimensions.w - half); center.y = Math.min(Math.max(center.y, half), dimensions.h - half); }
function setZoom(value, x = size.value / 2, y = size.value / 2) {
  const oldX = center.x + (x - size.value / 2) / scale.value;
  const oldY = center.y + (y - size.value / 2) / scale.value;
  zoom.value = Math.min(4, Math.max(1, value));
  center.x = oldX - (x - size.value / 2) / scale.value; center.y = oldY - (y - size.value / 2) / scale.value; clamp();
}
function move(x, y) { center.x -= x / scale.value; center.y -= y / scale.value; clamp(); }
let observer;
watch(() => props.file, async file => {
  if (url.value) URL.revokeObjectURL(url.value);
  dimensions.w = 0; dimensions.h = 0; pointers.clear();
  url.value = file ? URL.createObjectURL(file) : '';
  await nextTick();
  observer?.disconnect();
  if (stage.value) { size.value = stage.value.clientWidth; observer = new ResizeObserver(() => { size.value = stage.value.clientWidth; if (dimensions.w) clamp(); }); observer.observe(stage.value); }
});
function loaded(e) { dimensions.w = e.target.naturalWidth; dimensions.h = e.target.naturalHeight; zoom.value = 1; center.x = dimensions.w / 2; center.y = dimensions.h / 2; }
const pointers = new Map();
let pinch;
function point(e) { const rect = stage.value.getBoundingClientRect(); return { x: e.clientX - rect.left, y: e.clientY - rect.top }; }
function pair() { const [a, b] = [...pointers.values()]; return { dist: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
function down(e) { if (!dimensions.w) return; stage.value.setPointerCapture(e.pointerId); pointers.set(e.pointerId, point(e)); pinch = pointers.size === 2 ? { ...pair(), zoom: zoom.value } : null; }
function drag(e) { const old = pointers.get(e.pointerId); if (!old) return; const next = point(e); pointers.set(e.pointerId, next); if (pointers.size === 1) move(next.x - old.x, next.y - old.y); else if (pointers.size === 2 && pinch) { const p = pair(); move(p.x - pinch.x, p.y - pinch.y); setZoom(pinch.zoom * p.dist / pinch.dist, p.x, p.y); pinch.x = p.x; pinch.y = p.y; } }
function up(e) { pointers.delete(e.pointerId); pinch = pointers.size === 2 ? { ...pair(), zoom: zoom.value } : null; }
function wheel(e) { if (!dimensions.w) return; const p = point(e); setZoom(zoom.value * Math.exp(-e.deltaY * .0015), p.x, p.y); }
function key(e) { const amount = e.shiftKey ? 40 : 12; const actions = { ArrowLeft: () => move(amount, 0), ArrowRight: () => move(-amount, 0), ArrowUp: () => move(0, amount), ArrowDown: () => move(0, -amount), '+': () => setZoom(zoom.value * 1.1), '=': () => setZoom(zoom.value * 1.1), '-': () => setZoom(zoom.value / 1.1) }; if (actions[e.key]) { e.preventDefault(); actions[e.key](); } }
async function confirm() {
  try {
    const crop = Math.min(dimensions.w, dimensions.h) / zoom.value;
    const canvas = document.createElement('canvas'); canvas.width = 320; canvas.height = 320;
    canvas.getContext('2d').drawImage(image.value, center.x - crop / 2, center.y - crop / 2, crop, crop, 0, 0, 320, 320);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('图片处理失败，请重新选择');
    emit('confirm', new File([blob], 'avatar.png', { type: 'image/png' }));
  } catch (e) { toast.error(errorMessage(e)); }
}
onBeforeUnmount(() => { observer?.disconnect(); if (url.value) URL.revokeObjectURL(url.value); });
</script>
<template>
  <AppModal :open="!!file" title="调整头像" width="440px" @close="!busy && emit('close')">
    <div class="cropper"><div ref="stage" class="stage" tabindex="0" role="application" aria-label="拖动调整位置，滚轮或双指缩放" @pointerdown="down" @pointermove="drag" @pointerup="up" @pointercancel="up" @wheel.prevent="wheel" @keydown="key"><img v-if="url" ref="image" class="img" :src="url" :style="imageStyle" alt="" draggable="false" @load="loaded" /><span class="mask" /><span class="grid" /></div><div class="zoom row"><button type="button" class="btn btn-ghost btn-icon btn-sm" aria-label="缩小" @click="setZoom(zoom / 1.2)"><AppIcon name="zoomOut" :size="18" /></button><input type="range" min="1" max="4" step=".01" :value="zoom" class="range" aria-label="缩放" :style="{ '--p': `${(zoom - 1) / 3 * 100}%` }" @input="setZoom(Number($event.target.value))" /><button type="button" class="btn btn-ghost btn-icon btn-sm" aria-label="放大" @click="setZoom(zoom * 1.2)"><AppIcon name="zoomIn" :size="18" /></button></div></div>
    <template #footer><button type="button" class="btn btn-ghost" :disabled="busy" @click="emit('close')">取消</button><button type="button" class="btn btn-primary" :disabled="busy || !dimensions.w" @click="confirm">{{ busy ? '上传中…' : '使用头像' }}</button></template>
  </AppModal>
</template>
<style scoped>
.cropper { display: flex; flex-direction: column; align-items: center; gap: 16px; }.stage { position: relative; width: min(320px, 100%); aspect-ratio: 1; border-radius: var(--radius-md); background: var(--surface-2); overflow: hidden; touch-action: none; user-select: none; cursor: grab; }.stage:active { cursor: grabbing; }.img { position: absolute; top: 0; left: 0; max-width: none; transform-origin: 0 0; pointer-events: none; will-change: transform; }.mask { position: absolute; inset: 0; border-radius: 50%; box-shadow: 0 0 0 999px var(--overlay), inset 0 0 0 1.5px #ffffffe6; pointer-events: none; }.grid { position: absolute; inset: 0; pointer-events: none; opacity: 0; background: linear-gradient(90deg, transparent 33.2%, #fff7 33.3% 33.5%, transparent 33.6% 66.5%, #fff7 66.6% 66.8%, transparent 66.9%), linear-gradient(transparent 33.2%, #fff7 33.3% 33.5%, transparent 33.6% 66.5%, #fff7 66.6% 66.8%, transparent 66.9%); }.stage:active .grid, .stage:focus-visible .grid { opacity: 1; }.zoom { --gap: 6px; width: min(320px, 100%); }.zoom .btn { color: var(--ink-3); }.range { appearance: none; cursor: pointer; flex: 1; min-width: 0; height: 40px; background: none; margin: 0; }.range::-webkit-slider-runnable-track { height: 4px; border-radius: 4px; background: linear-gradient(90deg, var(--accent) var(--p), var(--line-strong) var(--p)); }.range::-webkit-slider-thumb { appearance: none; width: 22px; height: 22px; margin-top: -9px; border: 2px solid var(--accent); border-radius: 50%; background: var(--surface); box-shadow: var(--shadow-1); }.range::-moz-range-track { height: 4px; border-radius: 4px; background: var(--line-strong); }.range::-moz-range-thumb { width: 18px; height: 18px; border: 2px solid var(--accent); border-radius: 50%; background: var(--surface); }
</style>

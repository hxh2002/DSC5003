<script setup>
import { computed } from 'vue';

const props = defineProps({
  name: { type: String, required: true },
  size: { type: [Number, String], default: 20 }
});

const paths = {
  home: 'M3 11.5 12 4l9 7.5M5 10v10h5v-6h4v6h5V10',
  compass: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm3.5 5.5-2 5-5 2 2-5 5-2Z',
  warning: 'M12 3 2 20h20L12 3Zm0 5v5m0 3v.01',
  dice: 'M4 4h16v16H4zM8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01',
  pen: 'M4 20l4-1 10-10-3-3L5 16l-1 4Zm10-13 3 3',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm6.5 13.5 4 4',
  x: 'M6 6l12 12M18 6 6 18',
  check: 'M5 12l4 4 10-10',
  star: 'M12 3.5 14.9 9l6 .9-4.3 4.2 1 6-5.6-3-5.6 3 1-6L3.1 9.9l6-.9L12 3.5Z',
  heart: 'M12 21s-7-4.5-9.5-9A5.2 5.2 0 0 1 12 6a5.2 5.2 0 0 1 9.5 6c-2.5 4.5-9.5 9-9.5 9Z',
  share: 'M15 3h6v6m0-6-9 9M9 15H3v6h6v-6Z',
  chat: 'M4 5h16v11H8l-4 4V5Z',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 5v4l3 2',
  lock: 'M6 11V8a6 6 0 1 1 12 0v3M5 11h14v10H5z',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.4 7.4 0 0 0-2-1.2L14.5 2h-4l-.4 2.6a7.4 7.4 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.4 7.4 0 0 0 2 1.2l.4 2.6h4l.4-2.6a7.4 7.4 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.06-.4.1-.8.1-1.2Z',
  shield: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z',
  logout: 'M15 3h4v18h-4M10 12H3m0 0 4-4m-4 4 4 4',
  sliders: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  list: 'M4 6h16M4 12h16M4 18h16',
  arrowLeft: 'M19 12H5m0 0 6-6m-6 6 6 6',
  edit: 'M4 20l4-1 10-10-3-3L5 16l-1 4Zm10-13 3 3',
  bike: 'M6 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm12 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6 15l4-8h4l2 8m-6 0h6',
  sparkle: 'M12 3v4m0 10v4m-9-9h4m10 0h4M7 7l2.5 2.5M14.5 14.5 17 17M17 7l-2.5 2.5M9.5 14.5 7 17',
  ticket: 'M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8Z',
  refresh: 'M4 12a8 8 0 0 1 14-5.3L20 8m0-4v4h-4M20 12a8 8 0 0 1-14 5.3L4 16m0 4v-4h4',
  bowl: 'M3 12h18a8 8 0 0 1-16 0Zm2-4a7 7 0 0 1 14 0',
  plus: 'M12 5v14m-7-7h14',
  minus: 'M5 12h14',
  trash: 'M4 7h16m-2 0v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7m3 0V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  eyeOff: 'M3 3l18 18M10.6 10.6a3 3 0 0 0 4.2 4.2M9.9 5.1A9.7 9.7 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.1 6.1A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 4-.8',
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  sun: 'M12 4V2m0 20v-2m8-8h2M2 12h2m14.5-6.5 1.4-1.4M4.1 19.9l1.4-1.4m0-13-1.4-1.4M19.9 19.9l-1.4-1.4M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z',
  filter: 'M3 5h18l-7 8v6l-4 2v-8L3 5Z',
  copy: 'M9 9h10v10H9zM5 15H4V5h10v1',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1'
};

const d = computed(() => paths[props.name] || paths.home);
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.7"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path :d="d" />
  </svg>
</template>

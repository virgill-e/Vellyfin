<script setup lang="ts">
// Neige légère pendant les fêtes : flocons en CSS, sans interaction possible
// (pointer-events désactivés), masqués pendant la lecture et si le système
// demande de réduire les animations.
const FLAKES = 48;

/** Pseudo-aléatoire stable (même rendu à chaque affichage). */
function random(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

const flakes = Array.from({ length: FLAKES }, (_, i) => {
  const size = 2 + random(i + 1) * 4;
  return {
    left: `${random(i + 101) * 100}%`,
    size: `${size}px`,
    opacity: 0.35 + random(i + 201) * 0.5,
    duration: `${9 + random(i + 301) * 12}s`,
    delay: `${-random(i + 401) * 20}s`,
    drift: `${(random(i + 501) - 0.5) * 80}px`,
  };
});
</script>

<template>
  <div class="snowfall pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden="true">
    <span
      v-for="(flake, i) in flakes"
      :key="i"
      class="snowflake"
      :style="{
        left: flake.left,
        width: flake.size,
        height: flake.size,
        opacity: flake.opacity,
        animationDuration: flake.duration,
        animationDelay: flake.delay,
        '--drift': flake.drift,
      }"
    />
  </div>
</template>

<style scoped>
.snowflake {
  position: absolute;
  top: -10px;
  border-radius: 9999px;
  background: white;
  filter: blur(0.5px);
  animation-name: fall;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}

@keyframes fall {
  to {
    transform: translate(var(--drift), 105vh);
  }
}

@media (prefers-reduced-motion: reduce) {
  .snowfall {
    display: none;
  }
}
</style>

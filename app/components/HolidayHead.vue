<script setup lang="ts">
// Tête de l'auteur coiffée d'un bonnet de Noël, affichée devant le logo pendant les fêtes.
// Les photos détourées sont dans public/holiday ; le bonnet est dessiné ici.
// Pour changer de photo, modifier HEAD (le bonnet est calé pour chacune).

interface Head {
  src: string;
  width: number;
  height: number;
  viewBox: string;
  /** Position du bonnet sur la tête. */
  hat: string;
}

const HEADS = {
  "tete-1": {
    src: "/holiday/tete-1.png",
    width: 207,
    height: 256,
    viewBox: "-6 -46 236 302",
    hat: "translate(0 18) rotate(-10 108 44)",
  },
  "tete-2": {
    src: "/holiday/tete-2.png",
    width: 225,
    height: 256,
    viewBox: "-6 -46 254 302",
    hat: "translate(0 10) scale(1.1) rotate(-10 108 44)",
  },
} satisfies Record<string, Head>;

const HEAD: keyof typeof HEADS = "tete-2";

const head = HEADS[HEAD];
const id = useId();
</script>

<template>
  <svg :viewBox="head.viewBox" aria-hidden="true" class="overflow-visible">
    <defs>
      <!-- Bas du cou fondu, pour que la tête ne paraisse pas coupée net -->
      <linearGradient :id="`${id}-fade`" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0.72" stop-color="#fff" />
        <stop offset="1" stop-color="#000" />
      </linearGradient>
      <mask :id="`${id}-mask`" maskUnits="userSpaceOnUse" x="0" y="0" :width="head.width" :height="head.height">
        <rect x="0" y="0" :width="head.width" :height="head.height" :fill="`url(#${id}-fade)`" />
      </mask>
      <linearGradient :id="`${id}-red`" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0" stop-color="#e50914" />
        <stop offset="1" stop-color="#8f0610" />
      </linearGradient>
      <radialGradient :id="`${id}-fur`" cx="0.4" cy="0.35" r="0.8">
        <stop offset="0" stop-color="#ffffff" />
        <stop offset="1" stop-color="#d9dde3" />
      </radialGradient>
    </defs>

    <image :href="head.src" x="0" y="0" :width="head.width" :height="head.height" :mask="`url(#${id}-mask)`" />

    <g :transform="head.hat">
      <!-- Corps du bonnet, pointe retombant vers le logo -->
      <path d="M 30 44 C 40 -6 104 -52 200 -42 C 184 -24 172 4 186 44 Z" :fill="`url(#${id}-red)`" />
      <path d="M 70 10 C 100 -24 148 -42 190 -40" fill="none" stroke="#ff4d57" stroke-width="5" stroke-linecap="round" opacity="0.5" />
      <!-- Bordure en fourrure -->
      <rect x="20" y="30" width="176" height="30" rx="15" :fill="`url(#${id}-fur)`" />
      <!-- Pompon -->
      <circle cx="202" cy="-40" r="16" :fill="`url(#${id}-fur)`" />
    </g>
  </svg>
</template>

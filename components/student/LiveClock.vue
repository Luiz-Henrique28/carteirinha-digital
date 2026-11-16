<script setup lang="ts">
defineProps<{ dateLabel: string; time: string; live: boolean }>()
</script>

<template>
  <div class="relative overflow-hidden rounded-2xl bg-black/25 px-4 py-4 text-center">
    <div class="pointer-events-none absolute inset-x-0 top-0 h-1/4 bg-gradient-to-b from-transparent via-white/25 to-transparent scan-line" aria-hidden="true" />
    <p class="relative text-xs capitalize text-white/80">{{ dateLabel || '—' }}</p>
    <p class="relative mt-1 flex items-center justify-center gap-2 font-display text-4xl font-extrabold tabular-nums tracking-wide">
      <span v-if="live" class="relative flex h-2.5 w-2.5" aria-hidden="true">
        <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
        <span class="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-300" />
      </span>
      <time>{{ time }}</time>
    </p>
    <p class="relative mt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white/65">
      Horário de Brasília · atualização em tempo real
    </p>
  </div>
</template>

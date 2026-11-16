<script setup lang="ts">
defineProps<{ label: string; value: number; tone: 'warn' | 'ok' | 'bad' | 'neutral' }>()

const bar = { warn: 'bg-warn-dot', ok: 'bg-ok', bad: 'bg-bad', neutral: 'bg-ink-soft' }
</script>

<template>
  <div class="card relative overflow-hidden p-4 pl-6">
    <span class="absolute inset-y-0 left-0 w-1.5" :class="bar[tone]" aria-hidden="true" />
    <p class="text-xs font-semibold text-ink-soft">{{ label }}</p>
    <p class="font-display text-3xl font-extrabold">{{ value }}</p>
    <p class="text-xs text-ink-soft">solicitações</p>
  </div>
</template>

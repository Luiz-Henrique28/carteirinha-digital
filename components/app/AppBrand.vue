<script setup lang="ts">
import { ShieldCheck } from 'lucide-vue-next'

withDefaults(defineProps<{ compact?: boolean; center?: boolean }>(), { compact: false, center: false })
</script>

<template>
  <div class="flex items-center gap-3" :class="center ? 'justify-center' : ''">
    <div
      class="flex shrink-0 items-center justify-center rounded-xl bg-brand text-white"
      :class="compact ? 'h-9 w-9' : 'h-11 w-11'"
      aria-hidden="true"
    >
      <ShieldCheck :size="compact ? 20 : 24" />
    </div>
    <div class="leading-tight">
      <p class="font-display font-extrabold text-ink" :class="compact ? 'text-sm' : 'text-base'">Carteirinha Digital</p>
      <p class="text-xs text-ink-soft">Ferreiros - PE</p>
    </div>
  </div>
</template>

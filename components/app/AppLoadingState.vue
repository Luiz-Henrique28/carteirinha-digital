<script setup lang="ts">
import { Loader2 } from 'lucide-vue-next'

withDefaults(defineProps<{ text?: string }>(), { text: 'Carregando...' })
</script>

<template>
  <div class="flex flex-col items-center gap-3 px-6 py-16 text-ink-soft" role="status" aria-live="polite">
    <Loader2 class="animate-spin text-brand" :size="28" />
    <p class="text-sm">{{ text }}</p>
  </div>
</template>

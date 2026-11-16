<script setup lang="ts">
import { Inbox } from 'lucide-vue-next'

defineProps<{ title: string; text?: string }>()
</script>

<template>
  <div class="flex flex-col items-center gap-2 px-6 py-12 text-center">
    <div class="flex h-12 w-12 items-center justify-center rounded-full bg-page text-ink-soft"><Inbox :size="22" /></div>
    <p class="font-display font-bold">{{ title }}</p>
    <p v-if="text" class="max-w-sm text-sm text-ink-soft">{{ text }}</p>
    <slot />
  </div>
</template>

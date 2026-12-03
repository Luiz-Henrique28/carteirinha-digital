<script setup lang="ts">
import { ArrowLeft } from 'lucide-vue-next'

defineProps<{ badge: string; backTo?: string }>()
</script>

<template>
  <header class="mx-auto flex w-full max-w-[860px] items-center justify-between gap-3 px-4 py-4">
    <NuxtLink :to="backTo ?? '/'" class="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink">
      <ArrowLeft :size="16" aria-hidden="true" /> Voltar
    </NuxtLink>
    <AppBrand compact />
    <div class="flex items-center gap-2">
      <ThemeToggle />
      <span class="rounded-full bg-brand-light px-3 py-1 text-xs font-bold text-brand">{{ badge }}</span>
    </div>
  </header>
</template>

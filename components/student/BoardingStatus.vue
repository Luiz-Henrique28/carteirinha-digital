<script setup lang="ts">
import { Check, X } from 'lucide-vue-next'

defineProps<{
  /** null enquanto o relógio ainda não foi iniciado no cliente */
  allowed: boolean | null
  weekday: string
}>()
</script>

<template>
  <div
    class="flex items-center gap-3 rounded-2xl p-3.5"
    :class="allowed === false ? 'bg-bad-light text-[#7a1f1f] dark:text-red-100' : 'bg-ok-light text-[#0d5a41] dark:text-emerald-100'"
    role="status"
    aria-live="polite"
  >
    <span
      class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
      :class="allowed === false ? 'bg-bad' : 'bg-ok'"
      aria-hidden="true"
    >
      <X v-if="allowed === false" :size="22" />
      <Check v-else :size="22" />
    </span>
    <div class="min-w-0 flex-1">
      <p class="text-[10px] font-bold uppercase tracking-[0.14em] opacity-70">Uso da carteirinha hoje</p>
      <template v-if="allowed === null">
        <p class="font-display text-base font-extrabold">Verificando...</p>
      </template>
      <template v-else-if="allowed">
        <p class="font-display text-base font-extrabold">Liberada para embarque</p>
        <p class="text-xs">{{ weekday }} está entre os seus dias autorizados.</p>
      </template>
      <template v-else>
        <p class="font-display text-base font-extrabold">Não liberada para embarque</p>
        <p class="text-xs">{{ weekday }} não está entre os seus dias autorizados.</p>
      </template>
    </div>
    <span v-if="allowed" class="relative flex h-3 w-3" aria-hidden="true">
      <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-ok opacity-70" />
      <span class="relative inline-flex h-3 w-3 rounded-full bg-ok" />
    </span>
  </div>
</template>

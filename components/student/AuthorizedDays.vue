<script setup lang="ts">
import type { Day } from '~/types/pass'

const props = defineProps<{ days: Day[]; color: string }>()
const textColor = computed(() => shade(props.color, 0.25))
</script>

<template>
  <div>
    <p class="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-white/70">Dias autorizados</p>
    <ul class="flex flex-wrap gap-1.5">
      <li
        v-for="d in DAY_OPTIONS"
        :key="d.value"
        class="rounded-md px-2 py-1 text-[11px] font-bold"
        :class="days.includes(d.value) ? 'bg-white' : 'bg-white/15 text-white/70'"
        :style="days.includes(d.value) ? { color: textColor } : undefined"
        :aria-label="`${d.long}: ${days.includes(d.value) ? 'autorizado' : 'não autorizado'}`"
      >
        {{ d.short.toUpperCase() }}
      </li>
    </ul>
  </div>
</template>

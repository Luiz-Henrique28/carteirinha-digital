<script setup lang="ts">
import { Search } from 'lucide-vue-next'
import type { StatusFilter } from '~/types/admin'

defineProps<{ search: string; status: StatusFilter }>()
const emit = defineEmits<{ 'update:search': [v: string]; 'update:status': [v: StatusFilter] }>()

const tabs: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'Todas' },
  { value: 'PENDING', label: 'Pendentes' },
  { value: 'APPROVED', label: 'Aprovadas' },
  { value: 'REJECTED', label: 'Reprovadas' }
]
const id = useId()
</script>

<template>
  <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
    <div class="relative w-full lg:max-w-sm">
      <label :for="id" class="sr-only">Buscar por nome ou CPF</label>
      <Search :size="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
      <input
        :id="id"
        :value="search"
        type="search"
        placeholder="Buscar por nome ou CPF"
        class="h-11 w-full rounded-xl border border-line bg-white pl-9 pr-3 text-sm"
        @input="emit('update:search', ($event.target as HTMLInputElement).value)"
      />
    </div>
    <div class="flex flex-wrap gap-1" role="tablist" aria-label="Filtrar por status">
      <button
        v-for="t in tabs"
        :key="t.value"
        type="button"
        role="tab"
        :aria-selected="status === t.value"
        class="min-h-10 rounded-xl px-4 text-sm font-semibold"
        :class="status === t.value ? 'bg-brand text-white' : 'bg-white text-ink-soft border border-line hover:bg-page'"
        @click="emit('update:status', t.value)"
      >
        {{ t.label }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Search } from 'lucide-vue-next'
import type { StatusFilter } from '~/types/admin'

defineProps<{
  search: string
  status: StatusFilter
  semester: string
  semesters: string[]
  activeSemester?: string
}>()
const emit = defineEmits<{
  'update:search': [v: string]
  'update:status': [v: StatusFilter]
  'update:semester': [v: string]
}>()

const tabs: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'Todas' },
  { value: 'PENDING', label: 'Pendentes' },
  { value: 'APPROVED', label: 'Aprovadas' },
  { value: 'REJECTED', label: 'Reprovadas' }
]
const id = useId()
const semId = useId()
</script>

<template>
  <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
    <div class="flex flex-col gap-2 sm:flex-row sm:items-center lg:flex-1">
      <div class="relative w-full sm:max-w-xs">
        <label :for="id" class="sr-only">Buscar por nome ou CPF</label>
        <Search :size="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
        <input
          :id="id"
          :value="search"
          type="search"
          placeholder="Buscar por nome ou CPF"
          class="h-11 w-full rounded-xl border border-line bg-surface pl-9 pr-3 text-sm text-ink"
          @input="emit('update:search', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <div v-if="semesters.length > 0" class="sm:w-44">
        <label :for="semId" class="sr-only">Semestre</label>
        <select
          :id="semId"
          :value="semester"
          class="h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm font-semibold text-ink"
          @change="emit('update:semester', ($event.target as HTMLSelectElement).value)"
        >
          <option v-for="s in semesters" :key="s" :value="s">
            {{ s }}{{ s === activeSemester ? ' (vigente)' : '' }}
          </option>
        </select>
      </div>
    </div>

    <div class="flex flex-wrap gap-1" role="tablist" aria-label="Filtrar por status">
      <button
        v-for="t in tabs"
        :key="t.value"
        type="button"
        role="tab"
        :aria-selected="status === t.value"
        class="min-h-10 rounded-xl px-4 text-sm font-semibold"
        :class="status === t.value ? 'bg-brand text-white' : 'border border-line bg-surface text-ink-soft hover:bg-page'"
        @click="emit('update:status', t.value)"
      >
        {{ t.label }}
      </button>
    </div>
  </div>
</template>
